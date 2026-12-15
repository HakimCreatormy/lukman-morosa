// PawHaus AR - Setup step 2: configure the project for Android + ARCore.
// Safe to run more than once: every step checks before it changes anything.

using System.Linq;
using System.Text;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.XR.Management;
using UnityEditor.XR.Management.Metadata;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.XR.ARFoundation;
using PawHaus.Core;

namespace PawHaus.EditorTools
{
    public static class ProjectConfigurator
    {
        /// <summary>
        /// Placeholder package name. Pick your own BEFORE the first Google Play upload:
        /// it can never change afterwards. Format: com.yourname.appname (lowercase).
        /// </summary>
        public const string PlaceholderApplicationId = "com.yourstudio.pawhausar";

        public const string CompanyName = "PawHaus Studio";

        // ARCore needs Android 7.0 (API 24) or newer.
        public const int MinAndroidApiLevel = 24;

        public const string ArCoreLoaderType = "UnityEngine.XR.ARCore.ARCoreLoader";

        [MenuItem("PawHaus/Setup/2. Configure Project for Android AR", priority = 2)]
        public static void ConfigureAll()
        {
            var log = new StringBuilder("[PawHaus] Configure project:\n");

            if (!SwitchToAndroid(log))
            {
                Debug.LogError(log.ToString());
                EditorUtility.DisplayDialog("PawHaus setup",
                    "Android Build Support is not installed for this Unity version.\n\n" +
                    "Unity Hub > Installs > (your Unity 6) > gear icon > Add modules > " +
                    "tick 'Android Build Support' with OpenJDK and Android SDK & NDK Tools.",
                    "OK");
                return;
            }

            ConfigurePlayerSettings(log);
            var needsRestart = ConfigureInputHandling(log);
            AddArBackgroundToUrpRenderers(log);
            var xrOk = EnableArCoreLoader(log);
            BootSceneBuilder.EnsureBootScene(log);

            AssetDatabase.SaveAssets();
            Debug.Log(log.ToString());

            var message = new StringBuilder("Project configured. Details are in the Console.\n\n");
            if (!xrOk)
            {
                message.Append("ACTION: XR Plug-in Management was opened. Select the Android tab, " +
                               "tick 'Google ARCore', then run this menu item again.\n\n");
            }

            message.Append("Then finish the manual steps in pawhaus-ar/README.md " +
                           "(ARCore Requirement = Optional, Project Validation > Fix All), " +
                           "and run PawHaus > Setup > 3. Check Setup.");

            if (needsRestart)
            {
                message.Append("\n\nUnity must restart to switch to the new Input System.");
            }

            EditorUtility.DisplayDialog("PawHaus setup", message.ToString(), "OK");

            if (needsRestart && EditorUtility.DisplayDialog("PawHaus setup",
                    "Restart Unity now to apply the Input System change?", "Restart", "Later"))
            {
                EditorApplication.OpenProject(System.IO.Directory.GetCurrentDirectory());
            }
        }

        static bool SwitchToAndroid(StringBuilder log)
        {
            if (EditorUserBuildSettings.activeBuildTarget == BuildTarget.Android)
            {
                log.AppendLine("  = Build target already Android");
                return true;
            }

            if (!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.Android, BuildTarget.Android))
            {
                log.AppendLine("  ! Android Build Support module missing");
                return false;
            }

            var switched = EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.Android, BuildTarget.Android);
            log.AppendLine(switched ? "  + Switched build target to Android" : "  ! Could not switch to Android");
            return switched;
        }

        static void ConfigurePlayerSettings(StringBuilder log)
        {
            var android = NamedBuildTarget.Android;

            PlayerSettings.companyName = CompanyName;
            PlayerSettings.productName = AppInfo.DisplayName;

            // Only replace Unity's default id, never one you already chose.
            var currentId = PlayerSettings.GetApplicationIdentifier(android);
            if (string.IsNullOrEmpty(currentId) || currentId.Contains("DefaultCompany"))
            {
                PlayerSettings.SetApplicationIdentifier(android, PlaceholderApplicationId);
                log.AppendLine($"  + Package name set to placeholder {PlaceholderApplicationId} (choose your own before Play upload)");
            }

            if (string.IsNullOrEmpty(PlayerSettings.bundleVersion) || PlayerSettings.bundleVersion == "1.0")
            {
                PlayerSettings.bundleVersion = "0.1.0";
            }

            // Google Play requires 64-bit; IL2CPP is required for ARM64.
            PlayerSettings.SetScriptingBackend(android, ScriptingImplementation.IL2CPP);
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;

            if ((int)PlayerSettings.Android.minSdkVersion < MinAndroidApiLevel)
            {
                PlayerSettings.Android.minSdkVersion = (AndroidSdkVersions)MinAndroidApiLevel;
            }

            // "Automatic" = highest API level installed, which is what Google Play expects.
            PlayerSettings.Android.targetSdkVersion = AndroidSdkVersions.AndroidApiLevelAuto;

            // ARCore renders its camera feed with OpenGL ES 3 in AR Foundation 6.
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.Android, false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.Android, new[] { GraphicsDeviceType.OpenGLES3 });

            PlayerSettings.colorSpace = ColorSpace.Linear;

            // Portrait only for v1: simpler UI and natural for pet photos.
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.Portrait;

            log.AppendLine("  + Player settings: IL2CPP, ARM64, min API 24, target API auto, GLES3, Linear, Portrait");
        }

        /// <summary>Sets Active Input Handling to "Input System Package (New)". Returns true if Unity must restart.</summary>
        static bool ConfigureInputHandling(StringBuilder log)
        {
            const int inputSystemOnly = 1; // 0 = old Input Manager, 1 = Input System, 2 = both

            var playerSettings = Unsupported.GetSerializedAssetInterfaceSingleton("PlayerSettings");
            var serialized = new SerializedObject(playerSettings);
            var property = serialized.FindProperty("activeInputHandler");
            if (property == null)
            {
                log.AppendLine("  ? Could not read Active Input Handling. Set it by hand (see README).");
                return false;
            }

            if (property.intValue == inputSystemOnly)
            {
                log.AppendLine("  = Input handling already 'Input System Package (New)'");
                return false;
            }

            property.intValue = inputSystemOnly;
            serialized.ApplyModifiedProperties();
            log.AppendLine("  + Input handling set to 'Input System Package (New)' (restart needed)");
            return true;
        }

        /// <summary>Adds the AR camera-feed renderer feature to every URP renderer in the project.</summary>
        static void AddArBackgroundToUrpRenderers(StringBuilder log)
        {
            var guids = AssetDatabase.FindAssets("t:UniversalRendererData");
            if (guids.Length == 0)
            {
                log.AppendLine("  ! No URP renderer found. Was the project created from the 'Universal 3D' template?");
                return;
            }

            foreach (var guid in guids)
            {
                var path = AssetDatabase.GUIDToAssetPath(guid);
                var renderer = AssetDatabase.LoadAssetAtPath<UniversalRendererData>(path);
                if (renderer == null)
                {
                    continue;
                }

                if (renderer.rendererFeatures.Any(f => f is ARBackgroundRendererFeature))
                {
                    log.AppendLine($"  = AR Background feature already on {path}");
                    continue;
                }

                // Mirrors what URP's "Add Renderer Feature" button does.
                var feature = ScriptableObject.CreateInstance<ARBackgroundRendererFeature>();
                feature.name = nameof(ARBackgroundRendererFeature);
                AssetDatabase.AddObjectToAsset(feature, renderer);
                AssetDatabase.TryGetGUIDAndLocalFileIdentifier(feature, out string _, out long localId);

                var serialized = new SerializedObject(renderer);
                var features = serialized.FindProperty("m_RendererFeatures");
                var featureMap = serialized.FindProperty("m_RendererFeatureMap");

                features.arraySize++;
                features.GetArrayElementAtIndex(features.arraySize - 1).objectReferenceValue = feature;
                featureMap.arraySize++;
                featureMap.GetArrayElementAtIndex(featureMap.arraySize - 1).longValue = localId;
                serialized.ApplyModifiedProperties();

                EditorUtility.SetDirty(renderer);
                log.AppendLine($"  + Added AR Background feature to {path}");
            }
        }

        /// <summary>Ticks Google ARCore for Android in XR Plug-in Management. Returns false if the user must do it.</summary>
        static bool EnableArCoreLoader(StringBuilder log)
        {
            var general = XRGeneralSettingsPerBuildTarget.XRGeneralSettingsForBuildTarget(BuildTargetGroup.Android);
            if (general == null || general.AssignedSettings == null)
            {
                // Opening the page makes Unity create the XR settings assets.
                SettingsService.OpenProjectSettings("Project/XR Plug-in Management");
                log.AppendLine("  ! XR settings for Android do not exist yet. Tick ARCore by hand, then re-run.");
                return false;
            }

            general.InitManagerOnStart = true;
            EditorUtility.SetDirty(general);

            if (general.AssignedSettings.activeLoaders.Any(l => l != null && l.GetType().FullName == ArCoreLoaderType))
            {
                log.AppendLine("  = ARCore loader already enabled for Android");
                return true;
            }

            var assigned = XRPackageMetadataStore.AssignLoader(general.AssignedSettings, ArCoreLoaderType, BuildTargetGroup.Android);
            EditorUtility.SetDirty(general.AssignedSettings);
            log.AppendLine(assigned ? "  + Enabled ARCore loader for Android" : "  ! Could not enable ARCore loader");

            if (!assigned)
            {
                SettingsService.OpenProjectSettings("Project/XR Plug-in Management");
            }

            return assigned;
        }
    }
}
