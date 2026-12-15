// PawHaus AR - Setup step 1: install the AR packages.
//
// This file lives in its own assembly (PawHaus.Setup.Packages) with no references,
// so it always compiles, even before AR Foundation exists in the project.
// Every other PawHaus script waits for these packages (see the asmdef
// "defineConstraints"), so a fresh project never opens with compile errors.

using System.Text;
using UnityEditor;
using UnityEditor.PackageManager;
using UnityEditor.PackageManager.Requests;
using UnityEngine;

namespace PawHaus.EditorTools
{
    public static class PackageInstaller
    {
        // No versions on purpose: Package Manager then installs the version
        // that Unity recommends for the editor you have installed.
        static readonly string[] RequiredPackages =
        {
            "com.unity.inputsystem",
            "com.unity.xr.management",
            "com.unity.xr.arfoundation",
            "com.unity.xr.arcore",
        };

        static AddAndRemoveRequest s_Request;

        [MenuItem("PawHaus/Setup/1. Install AR Packages", priority = 1)]
        public static void InstallPackages()
        {
            if (s_Request != null && !s_Request.IsCompleted)
            {
                Debug.Log("[PawHaus] Package install is already running. Please wait.");
                return;
            }

            Debug.Log("[PawHaus] Installing: " + string.Join(", ", RequiredPackages));
            s_Request = Client.AddAndRemove(RequiredPackages, null);
            EditorApplication.update += WaitForRequest;
        }

        static void WaitForRequest()
        {
            if (s_Request == null || !s_Request.IsCompleted)
            {
                return;
            }

            EditorApplication.update -= WaitForRequest;

            if (s_Request.Status == StatusCode.Success)
            {
                var summary = new StringBuilder("[PawHaus] Packages installed:\n");
                foreach (var package in s_Request.Result)
                {
                    foreach (var wanted in RequiredPackages)
                    {
                        if (package.name == wanted)
                        {
                            summary.AppendLine($"  {package.name} {package.version}");
                        }
                    }
                }

                Debug.Log(summary.ToString());
                EditorUtility.DisplayDialog(
                    "PawHaus setup",
                    "AR packages are installed.\n\nWait for Unity to finish compiling, then run:\n" +
                    "PawHaus > Setup > 2. Configure Project for Android AR",
                    "OK");
            }
            else
            {
                Debug.LogError("[PawHaus] Package install failed: " + s_Request.Error?.message);
                EditorUtility.DisplayDialog(
                    "PawHaus setup",
                    "Package install failed. See the Console for details.\n\n" +
                    "Manual fallback: Window > Package Manager > Unity Registry, then install " +
                    "'AR Foundation' and 'Google ARCore XR Plugin'.",
                    "OK");
            }

            s_Request = null;
        }
    }
}
