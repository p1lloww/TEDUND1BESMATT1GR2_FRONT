import { fakeToken } from './testing';
import { isTokenExpired, tokenExpiry } from './token';

describe('token', () => {
  it('lê a expiração do JWT', () => {
    const expiry = tokenExpiry(fakeToken(60));
    expect(expiry).toBeGreaterThan(Date.now());
  });

  it('detecta token expirado', () => {
    expect(isTokenExpired(fakeToken(-10))).toBe(true);
    expect(isTokenExpired(fakeToken(600))).toBe(false);
  });

  it('não considera expirado um token sem exp legível', () => {
    expect(tokenExpiry('opaco')).toBeNull();
    expect(isTokenExpired('opaco')).toBe(false);
    expect(isTokenExpired('a.%%%.c')).toBe(false);
  });
});
