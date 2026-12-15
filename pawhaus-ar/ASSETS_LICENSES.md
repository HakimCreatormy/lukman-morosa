# Asset sources and licences

Every third-party file in the project must have a row here before it is committed.
Only original work, procedurally generated content, or CC0 assets are allowed (see `docs/DECISIONS.md`).

| Asset / folder | Source (URL) | Author | Licence | Date added | Notes |
| --- | --- | --- | --- | --- | --- |
| Unity Universal 3D template files (`Assets/Settings`, `Assets/Scenes/SampleScene`, `Assets/TutorialInfo`) | Unity Hub template | Unity Technologies | Unity Companion License | Milestone 1 | Engine template; not shipped in the build except URP settings |
| `LegacyRuntime.ttf` (diagnostics screen font) | Built into Unity | Unity Technologies | Unity Companion License | Milestone 1 | Temporary, replaced by the game font in Milestone 3 |

## Code packages

| Package | Licence | Notes |
| --- | --- | --- |
| AR Foundation, Google ARCore XR Plugin, XR Plug-in Management, Input System, URP | Unity Companion License | Unity Registry. ARCore runtime is Google Play Services for AR (Google APIs Terms) |
