import type { AudioDevice, StartOptions } from './types';

/** Called only while capture is idle. A legacy name migrates only when unambiguous. */
export function validateDevices(
	current: StartOptions,
	microphones: AudioDevice[],
	outputs: AudioDevice[]
): StartOptions {
	const matches = microphones.filter((device) => device.name === current.micDeviceName);
	const micId = current.micDeviceId ?? (matches.length === 1 ? matches[0].id : null);
	return {
		...current,
		micDeviceName: null,
		micDeviceId: microphones.some((device) => device.id === micId) ? micId : null,
		systemDeviceId:
			current.systemCapture?.kind === 'application' ||
			outputs.some((device) => device.id === current.systemDeviceId)
				? current.systemDeviceId
				: null
	};
}

/** The headset System default would open with the preference on, mirroring the core's
 *  `choose_microphone`: the best `headsetScore` at or over the threshold, a tie going
 *  to the system default, then to list order. Null when none is connected. */
export function preferredHeadset(microphones: AudioDevice[]): AudioDevice | null {
	let best: AudioDevice | null = null;
	for (const device of microphones) {
		if (device.headsetScore < 40) continue;
		if (
			!best ||
			device.headsetScore > best.headsetScore ||
			(device.headsetScore === best.headsetScore && device.isDefault && !best.isDefault)
		) {
			best = device;
		}
	}
	return best;
}
