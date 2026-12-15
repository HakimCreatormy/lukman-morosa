# PawHaus AR

Design a cat house, place it life-size in your room with AR, and photograph it next to your pet.

Unity 6 LTS · URP · AR Foundation + ARCore · Android · uGUI

| Milestone | Status |
| --- | --- |
| 1. Project setup | **Ready to test** |
| 2. Catalogue and assembler | Not started |
| 3–12 | Not started |

Design decisions and open questions: [`docs/DECISIONS.md`](docs/DECISIONS.md). Asset licences: [`ASSETS_LICENSES.md`](ASSETS_LICENSES.md).

## Folder layout

```
pawhaus-ar/
  Assets/_Project/          everything we make (Unity template files stay outside it)
    Scripts/                runtime code, assembly PawHaus.Runtime
      Core/ UI/ Diagnostics/
      Catalog/ Builder/ AR/ Data/ Economy/ Services/   (filled from Milestone 2)
    Editor/                 editor tools, assembly PawHaus.Editor
      Setup/                package installer (own assembly, always compiles)
    Scenes/ Prefabs/ Art/ Audio/ Settings/
  docs/
```

---

## Milestone 1 setup (one time, about 45 minutes)

You need a Windows or Mac computer, an Android phone that supports ARCore
([check here](https://developers.google.com/ar/devices)) and a USB cable.

### A. Install the tools

1. Install **Unity Hub** from unity.com/download.
2. Unity Hub > **Installs** > **Install Editor** > pick the newest **Unity 6 LTS** (version starting `6000.`, marked LTS).
3. On the modules screen tick **Android Build Support**, and under it **OpenJDK** and **Android SDK & NDK Tools**. Accept the licences and install.
4. Install **GitHub Desktop** (desktop.github.com) and sign in.
5. GitHub Desktop > **File > Clone repository** > `HakimCreatormy/lukman-morosa` > **Clone**.
6. Top bar **Current branch** > choose `claude/jolly-johnson-4me1k5`. If GitHub Desktop asks to initialise Git LFS, click **Initialize Git LFS**.

### B. Create the Unity project

We start from Unity's own **Universal 3D** template so URP is set up correctly for mobile, then add our files.

1. Unity Hub > **Projects** > **New project**.
2. Editor version: your Unity 6 LTS. Template: **Universal 3D**.
3. Project name: `PawHausTemplate`. Location: your Desktop. Untick "Connect to Unity Cloud" if shown. Click **Create project**.
4. When the Unity Editor has fully opened, close it (**File > Exit**).
5. Open `Desktop/PawHausTemplate` in File Explorer / Finder. Copy the three folders **Assets**, **Packages** and **ProjectSettings**.
6. Paste them into the cloned repo's `lukman-morosa/pawhaus-ar/` folder. When asked about the existing `Assets` folder, choose **merge** (Windows: "Yes"; Mac: **Merge**, not Replace). No files should need replacing.
7. You can delete `Desktop/PawHausTemplate` afterwards.
8. Unity Hub > **Projects** > **Add** (dropdown) > **Add project from disk** > select `lukman-morosa/pawhaus-ar` > open it.

### C. Run the PawHaus setup menu

1. Menu bar **PawHaus > Setup > 1. Install AR Packages**. Wait until the dialog says the packages are installed and Unity finishes compiling (spinner bottom-right stops).
2. **PawHaus > Setup > 2. Configure Project for Android AR**. This switches to Android, sets IL2CPP / ARM64 / min API 24 / OpenGL ES 3 / Linear / Portrait, turns on the new Input System, adds AR to the URP renderers, enables ARCore and creates the Boot scene.
   - If asked to save the open scene, choose **Don't Save**.
   - If it says XR Plug-in Management was opened: click the **Android** tab (robot icon), tick **Google ARCore**, then run step 2 again.
   - If it asks to restart Unity for the Input System, click **Restart**.
3. **Edit > Project Settings > XR Plug-in Management > ARCore** (left list, under XR Plug-in Management):
   - **Requirement: Optional** (so phones without ARCore can still install the app and use studio photo mode).
   - **Depth: Optional**.
4. **Edit > Project Settings > XR Plug-in Management > Project Validation** > **Android** tab > click **Fix All** if any issues are listed. Close the window.
5. **PawHaus > Setup > 3. Check Setup**. Open **Window > General > Console**. You want `All checks passed.`

### D. Put it on your phone

1. Phone: **Settings > About phone** > tap **Build number** 7 times (some phones: **Software information > Build number**).
2. **Settings > System > Developer options** > turn on **USB debugging**.
3. Plug the phone in. On the phone, tap **Allow** for USB debugging (tick "Always allow").
4. Unity: **File > Build Profiles** > select **Android** (it should already say "Active").
5. **Run Device**: pick your phone (click **Refresh** if empty).
6. Click **Build And Run**. Save as `pawhaus-ar/Builds/pawhaus-dev.apk` (the `Builds` folder is git-ignored). The first build takes 5–15 minutes.

### E. What to test on the phone

| Check | Expected |
| --- | --- |
| App opens | Cream screen titled **PawHaus AR**, "Milestone 1 - device check" |
| Orientation | Stays portrait when you rotate the phone |
| Safe area | No text hidden under the notch, camera hole or gesture bar |
| ARCore line | "Supported and ready", or "must be installed" with an install button. Tap it, install from Play Store, return and tap **Check again** |
| Depth line | Any value is fine for now (true depth support is checked in Milestone 5/6) |
| Taps counter | Goes up by one per tap |
| FPS | About 60 (some phones cap at their screen rate) |

Please send me: the ARCore line, the Depth line, the FPS, and the device/GPU lines.
If anything fails, send the Console errors (Unity) or a screenshot (phone).

### F. Save your work to GitHub

GitHub Desktop will now show many new files (Packages, ProjectSettings, template assets, Boot scene). Summary: `Milestone 1: Unity project baseline` > **Commit to claude/jolly-johnson-4me1k5** > **Push origin**.
Do not upload Unity files through the GitHub website: it skips Git LFS.

Optional, for cleaner merges of scenes/prefabs later: [Unity Smart Merge setup](https://docs.unity3d.com/Manual/SmartMerge.html) (`unityyamlmerge` driver is already referenced in `.gitattributes`).

---

## Known issues (Milestone 1)

- The code was written and syntax-checked without a Unity Editor (none is available in my build environment). If Unity shows compile errors after step C1, copy them from the Console and send them to me.
- The diagnostics screen is a temporary developer screen, replaced by the real Home screen in Milestone 3.
- The template's `SampleScene`, `TutorialInfo` and `Readme` stay in the project but are excluded from the build. They can be deleted any time.
- Package name is a placeholder (`com.yourstudio.pawhausar`). See open question 3 in `docs/DECISIONS.md`.
