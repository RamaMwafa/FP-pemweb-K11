import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password';

describe('password utility', () => {
  it('rejects empty passwords when hashing', async () => {
    await expect(hashPassword('')).rejects.toThrow('Password tidak boleh kosong');
  });

  it('produces unique salted hashes that differ from plaintext', async () => {
    const plain = 'KantinKampus2026!';
    const hashA = await hashPassword(plain);
    const hashB = await hashPassword(plain);

    expect(hashA).not.toBe(plain);
    expect(hashB).not.toBe(plain);
    expect(hashA).not.toBe(hashB);
    expect(hashA.startsWith('$2')).toBe(true);
  });

  it('verifies matching passwords and rejects mismatches or malformed inputs', async () => {
    const hash = await hashPassword('RahasiaKantin#11');

    await expect(verifyPassword('RahasiaKantin#11', hash)).resolves.toBe(true);
    await expect(verifyPassword('SalahPassword', hash)).resolves.toBe(false);
    await expect(verifyPassword('', hash)).resolves.toBe(false);
    await expect(verifyPassword('RahasiaKantin#11', '')).resolves.toBe(false);
    await expect(verifyPassword('RahasiaKantin#11', 'not-a-valid-hash')).resolves.toBe(
      false
    );
  });
});
