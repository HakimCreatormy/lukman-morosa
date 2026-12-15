# Decisions, risks and open questions

## Decisions made in Milestone 1

| # | Decision | Why |
| --- | --- | --- |
| D1 | Unity project lives in `pawhaus-ar/` inside the existing repo, on a feature branch | Repo already holds the Lukman Morosa web app; keeps the two apart. See Q1 |
| D2 | Start from Unity's **Universal 3D** template, then add our files | Gives a correct mobile URP setup without hand-written settings |
| D3 | Packages installed by name without pinned versions | Unity picks the versions it recommends for your exact editor |
| D4 | **uGUI** (not UI Toolkit) for all UI | Mature on mobile, easy tween animations, world-space UI for AR labels, many examples |
| D5 | Three assemblies: `PawHaus.Runtime`, `PawHaus.Editor`, `PawHaus.Setup.Packages` | Faster compiles; the installer compiles even before AR packages exist |
| D6 | OpenGL ES 3 only, Linear colour, IL2CPP, ARM64, min API 24, target API "automatic" | ARCore requirements and Google Play 64-bit rule |
| D7 | Portrait only for v1 | Simpler layouts; pet photos are usually portrait |
| D8 | ARCore **Requirement = Optional**, **Depth = Optional** | App must install and work (studio photo mode) on phones without ARCore |
| D9 | Builder runs at 60 fps; AR will follow the camera rate (usually 30) | Matches the performance targets |
| D10 | `.meta` files are committed | Stable asset GUIDs between machines and milestones |

## Risks and open questions (please answer when you can)

**Q1. Public repo and GitHub Pages.** `lukman-morosa` is public and serves GitHub Pages from `main`.
If this branch is merged into `main`, the whole Unity project (code and art) becomes public and part of the Pages site.
Recommendation: move PawHaus AR to its **own private repository** before merging anything. I can create it for you if you ask.

**Q2. Git LFS storage.** Art, audio and screenshots go through Git LFS. GitHub's free LFS allowance is limited;
check *GitHub > Settings > Billing* as the project grows.

**Q3. Package name (application ID).** Currently `com.yourstudio.pawhausar`. Once an app is uploaded to Google Play this ID
can never change. Please choose it before Milestone 12, e.g. `com.<yourname>.pawhaus`.

**Q4. App name.** "PawHaus" may already be used by pet businesses. Search Google Play and your local trademark register
before the store listing (Milestone 12). The name is one constant: `Assets/_Project/Scripts/Core/AppInfo.cs`.

**Q5. AR video capture (Milestone 6).** Unity has no built-in way to record video on Android at runtime. Options:
- (a) Write our own small Android plugin using Android's `MediaCodec` (free, more work, full control). **Recommended.**
- (b) Buy a recorder plugin from the Asset Store (paid, faster).
I will not add (b) without your approval.

**Q6. Save to gallery and share sheet (Milestone 6).** Needs Android native code. Options:
- (a) Free open-source plugins *NativeGallery* and *NativeShare* (MIT licence, widely used). **Recommended.**
- (b) Our own small plugin.
These are third-party SDKs, so I need your approval for (a).

**Q7. Audience and Google Play Families policy.** A cute pet game can count as "appealing to children".
If children are in the target audience, Google restricts which ad and analytics SDKs we may use (Milestone 10)
and adds Families policy requirements. Please decide: target age **13+ only**, or **all ages including children**.

**Q8. Google Play target API level.** Unity uses the highest Android API installed. Google raises the required level
every year; we confirm the current requirement at Milestone 12.

**Q9. New personal developer account.** If your Play Console account is a new personal account, Google requires a closed
test with at least 12 testers for 14 days before production. Start recruiting testers early (Milestone 11).
