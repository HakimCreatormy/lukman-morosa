// PawHaus AR - Setup step 3: verify everything Milestone 1 needs.
// Prints a pass/fail list to the Console. Changes nothing.

using System.Linq;
using System.Text;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.XR.Management;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.XR.ARFoundation;

namespace PawHaus.EditorTools
{
    public static class SetupChecker
    {
        [MenuItem("PawHaus/Setup/3. Check Setup", priority = 3)]
        public static void RunChecks()
        {
            var report = new StringBuilder("[PawHaus] Setup check:\n");
            var failures = 0;

            void Check(bool ok, string label, string fix)
            {
                report.AppendLine(ok ? $"  PASS  {label}" : $"  FAIL  {label}  ->  {fix}");
                if (!ok) failures++;
            }

            var android = NamedBuildTarget.Android;

            Check(EditorUserBuildSettings.activeBuildTarget == BuildTarget.Android,
                "Active build target is Android", "File > Build Profiles > Android > Switch Platform");

            Check(PlayerSettings.GetScriptingBackend(android) == ScriptingImplementation.IL2CPP,
                "Scripting backend IL2CPP", "Run step 2 again");

            Check(PlayerSettings.Android.targetArchitectures == AndroidArchitecture.ARM64,
                "ARM64 only", "Run step 2 again");

            Check((int)PlayerSettings.Android.minSdkVersion >= ProjectConfigurator.MinAndroidApiLevel,
                "Minimum API level 24+", "Run step 2 again");

            var apis = PlayerSettings.GetGraphicsAPIs(BuildTarget.Android);
            Check(apis.Length > 0 && apis[0] == GraphicsDeviceType.OpenGLES3,
                "OpenGL ES 3 is the first graphics API", "Run step 2, or Project Validation > Fix All");

            Check(PlayerSettings.colorSpace == ColorSpace.Linear, "Linear colour space", "Run step 2 again");

            Check(GraphicsSettings.defaultRenderPipeline is UniversalRenderPipelineAsset,
                "URP is the active render pipeline", "Create the project from the 'Universal 3D' template");

            var renderers = AssetDatabase.FindAssets("t:UniversalRendererData")
                .Select(g => AssetDatabase.LoadAssetAtPath<UniversalRendererData>(AssetDatabase.GUIDToAssetPath(g)))
                .Where(r => r != null)
                .ToList();
            Check(renderers.Count > 0 && renderers.All(r => r.rendererFeatures.Any(f => f is ARBackgroundRendererFeature)),
                "AR Background Renderer Feature on every URP renderer", "Run step 2 again");

            var general = XRGeneralSettingsPerBuildTarget.XRGeneralSettingsForBuildTarget(BuildTargetGroup.Android);
            var arCoreOn = general != null && general.AssignedSettings != null &&
                           general.AssignedSettings.activeLoaders.Any(l => l != null &&
                               l.GetType().FullName == ProjectConfigurator.ArCoreLoaderType);
            Check(arCoreOn, "ARCore enabled in XR Plug-in Management (Android)",
                "Project Settings > XR Plug-in Management > Android tab > tick Google ARCore");
            Check(general != null && general.InitManagerOnStart,
                "Initialize XR on Startup (Android)", "Project Settings > XR Plug-in Management > Android tab");

            var playerSettings = new SerializedObject(Unsupported.GetSerializedAssetInterfaceSingleton("PlayerSettings"));
            var inputHandler = playerSettings.FindProperty("activeInputHandler");
            Check(inputHandler != null && inputHandler.intValue == 1,
                "Active Input Handling = Input System Package (New)",
                "Project Settings > Player > Other Settings > Active Input Handling, then restart");

            var scenes = EditorBuildSettings.scenes;
            Check(scenes.Length > 0 && scenes[0].path == BootSceneBuilder.BootScenePath && scenes[0].enabled,
                "Boot scene is the first enabled scene", "PawHaus > Setup > Rebuild Boot Scene");

            var appId = PlayerSettings.GetApplicationIdentifier(android);
            if (appId == ProjectConfigurator.PlaceholderApplicationId)
            {
                report.AppendLine($"  NOTE  Package name is still the placeholder '{appId}'. Fine for testing; " +
                                  "choose your own before the first Google Play upload.");
            }

            report.AppendLine("  NOTE  Also confirm by hand: XR Plug-in Management > ARCore > Requirement = Optional, Depth = Optional.");
            report.AppendLine(failures == 0 ? "All checks passed." : $"{failures} check(s) failed.");

            if (failures == 0)
            {
                Debug.Log(report.ToString());
            }
            else
            {
                Debug.LogWarning(report.ToString());
            }
        }
    }
}
