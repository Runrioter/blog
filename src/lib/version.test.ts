import { describe, expect, it } from 'vitest';
import { versionLabel } from './version.ts';

describe('versionLabel', () => {
	it('shortens the git sha the build configures (regression: parseInt read its leading digits as a date)', () => {
		expect(versionLabel('9589e8ec842377f4c85de22e08d5c165fcdef4bb')).toBe('9589e8e');
		// every other sha shape too — a build id is never a timestamp, however numeric it looks
		expect(versionLabel('1234567890abcdef1234567890abcdef12345678')).toBe('1234567');
		expect(versionLabel('1234567890'.repeat(4))).toBe('1234567');
		expect(versionLabel('abc1234def5678')).toBe('abc1234');
	});

	it('formats kit’s default Date.now() build stamp as a date', () => {
		expect(versionLabel('1700000000000')).toBe('2023-11-14');
		expect(versionLabel(String(Date.UTC(2026, 11, 6)))).toBe('2026-12-06');
	});

	it('leaves any other numeric build id alone rather than inventing an epoch date', () => {
		// 12 digits = seconds-ish; formatting that as a date produced the "1970-01-01" status bar
		expect(versionLabel('170000000000')).toBe('1700000');
		expect(versionLabel('9589')).toBe('9589');
	});
});
