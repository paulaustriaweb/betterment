import { chainPoint, walkStart } from '../walk';

describe('walkStart', () => {
  const now = new Date('2026-12-14T22:00:00');

  it('carries on from where the last entry ended', () => {
    const end = new Date('2026-12-14T13:30:00');
    expect(walkStart(end, now)).toEqual(end);
  });

  it('starts the day fresh when the last entry is too old', () => {
    expect(walkStart(new Date('2026-12-12T09:00:00'), now)).toEqual(new Date('2026-12-14T00:00:00'));
    expect(chainPoint(new Date('2026-12-12T09:00:00'), now)).toBeNull();
  });

  it('never carries on from an entry ending in the future', () => {
    expect(chainPoint(new Date('2026-12-14T23:00:00'), now)).toBeNull();
  });

  it('before 5 AM, starts at the top of yesterday', () => {
    expect(walkStart(null, new Date('2026-12-15T02:00:00'))).toEqual(new Date('2026-12-14T00:00:00'));
  });
});
