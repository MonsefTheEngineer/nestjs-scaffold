const { spawnSync } = require('node:child_process');
const net = require('node:net');

const COMPOSE_FILE = 'docker-compose.e2e.yml';
const COMPOSE_PROJECT = process.env.E2E_COMPOSE_PROJECT || 'nestjs-scaffold-e2e';
const DB_HOST = process.env.E2E_DB_HOST || '127.0.0.1';
const DB_PORT = Number(process.env.E2E_POSTGRES_PORT || '55432');
const DB_NAME = process.env.E2E_POSTGRES_DB || 'nestjs_scaffold_test';
const DB_USER = process.env.E2E_POSTGRES_USER || 'postgres';
const DB_PASSWORD = process.env.E2E_POSTGRES_PASSWORD || 'postgres';

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    env,
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    const details = args.length > 0 ? ` ${args.join(' ')}` : '';
    throw new Error(`Command failed: ${command}${details}`);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function waitForPort(host, port, timeoutMs = 30000, intervalMs = 500) {
  return new Promise((resolve, reject) => {
    const start = Date.now();

    const tryConnect = () => {
      const socket = net.createConnection({ host, port });

      socket.once('connect', () => {
        socket.destroy();
        resolve();
      });

      socket.once('error', () => {
        socket.destroy();

        if (Date.now() - start >= timeoutMs) {
          reject(new Error(`Database is not reachable on ${host}:${port}`));
          return;
        }

        setTimeout(tryConnect, intervalMs);
      });
    };

    tryConnect();
  });
}

async function main() {
  const databaseUrl =
    process.env.E2E_DATABASE_URL ||
    `postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}?schema=public`;

  const e2eEnv = {
    ...process.env,
    NODE_ENV: 'test',
    DATABASE_URL: databaseUrl,
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'test-access-secret',
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'test-refresh-secret',
    JWT_ACCESS_EXPIRATION: process.env.JWT_ACCESS_EXPIRATION || '15m',
    JWT_REFRESH_EXPIRATION: process.env.JWT_REFRESH_EXPIRATION || '7d',
    CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
    THROTTLE_TTL: process.env.THROTTLE_TTL || '60000',
    THROTTLE_LIMIT: process.env.THROTTLE_LIMIT || '100',
  };

  const jestArgs = process.argv.slice(2);
  const composeArgs = ['compose', '-p', COMPOSE_PROJECT, '-f', COMPOSE_FILE];

  try {
    run('docker', [...composeArgs, 'up', '-d', 'db']);
    await waitForPort(DB_HOST, DB_PORT);
    let migrationError;

    for (let attempt = 1; attempt <= 10; attempt += 1) {
      try {
        run('npx', ['prisma', 'migrate', 'deploy'], e2eEnv);
        migrationError = undefined;
        break;
      } catch (error) {
        migrationError = error;
        await sleep(1000);
      }
    }

    if (migrationError) {
      throw migrationError;
    }

    run('npx', ['jest', '--config', './test/jest-e2e.json', ...jestArgs], e2eEnv);
  } finally {
    try {
      run('docker', [...composeArgs, 'down', '-v']);
    } catch {
      // Best-effort cleanup; the original error should remain the primary failure signal.
    }
  }
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error.message);
  process.exit(1);
});
