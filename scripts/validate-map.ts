import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { mapStyle } from '../src/features/map/local-style';
for (const dark of [true, false])
  for (const dir of ['file:///storage/maps/test/', undefined]) {
    const style = mapStyle(dark, dir);
    const errors = validateStyleMin(style);
    console.log(
      style.name ?? 'local',
      dark,
      errors.map((e) => e.message)
    );
    if (errors.length) process.exitCode = 1;
  }
