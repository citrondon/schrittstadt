# Third-party notices

These components are included in the source distribution. Keep their license texts with the corresponding files.

| Component | Files | License |
| --- | --- | --- |
| Three.js | `dist/vendor/three.core.min.js`, `dist/vendor/three.module.min.js` | [MIT, copyright Three.js authors](dist/vendor/THREE-LICENSE.txt) |
| Jersey 10 | `dist/fonts/jersey.ttf` | [SIL Open Font License 1.1, copyright the Soft Type Project Authors](dist/fonts/jersey10-OFL.txt) |
| Space Grotesk | `dist/fonts/space.ttf` | [SIL Open Font License 1.1, copyright the Space Grotesk Project Authors](dist/fonts/spacegrotesk-OFL.txt) |

The Python setup installs the separately distributed `cryptography` dependency under Apache-2.0 or BSD-3-Clause and resolves its dependencies. The source archive includes the requirement, and the installed distributions provide their own license metadata.

The game draws its in-game icons and pixel art in code and generates its audio with Web Audio. The desktop icons use the house design from [the Wear OS vector drawable](wear/res/drawable/icon.xml).

These notices document the bundled third-party licenses. The [MIT License for Schrittstadt](LICENSE) applies to the project code. The bundled components retain the licenses listed above.

The browser generates QR codes locally with [qrcode-generator 2.0.4](dist/vendor/qrcode.js), copyright 2009 Kazuhiko Arase, under the [MIT license](dist/vendor/QRCODE-LICENSE.txt). The Android app bundles ZXing Core 3.5.3, copyright ZXing authors, under the [Apache License 2.0](phone/ZXING-LICENSE.txt). The scanner processes frames on the device.
