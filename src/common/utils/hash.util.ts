import { hash, compare } from 'bcrypt';

const SALT_ROUNDS = 10;

export async function hashData(data: string): Promise<string> {
  return hash(data, SALT_ROUNDS);
}

export async function compareHash(data: string, encrypted: string): Promise<boolean> {
  return compare(data, encrypted);
}
