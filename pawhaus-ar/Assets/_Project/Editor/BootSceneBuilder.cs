// Creates the Boot scene (first scene the app loads) and puts it first in the build.
// Built from code so we never hand-edit scene YAML.

using System.Collections.Generic;
using System.IO;
using System.Text;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using PawHaus.Core;
using PawHaus.Diagnostics;

namespace PawHaus.EditorTools
{
    public static class BootSceneBuilder
    {
        public const string BootScenePath = "Assets/_Project/Scenes/Boot.unity";

        [MenuItem("PawHaus/Setup/Rebuild Boot Scene", priority = 20)]
        public static void RebuildBootScene()
        {
            if (File.Exists(BootScenePath) &&
                !EditorUtility.DisplayDialog("PawHaus", "Replace the existing Boot scene?", "Replace", "Cancel"))
            {
                return;
            }

            var log = new StringBuilder("[PawHaus] Boot scene:\n");
            CreateBootScene(log);
            AddBootSceneToBuild(log);
            Debug.Log(log.ToString());
        }

        /// <summary>Creates the Boot scene only if missing, and makes sure it is scene 0 in the build.</summary>
        public static void EnsureBootScene(StringBuilder log)
        {
            if (File.Exists(BootScenePath))
            {
                log.AppendLine($"  = Boot scene exists at {BootScenePath}");
            }
            else
            {
                CreateBootScene(log);
            }

            AddBootSceneToBuild(log);
        }

        static void CreateBootScene(StringBuilder log)
        {
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())
            {
                log.AppendLine("  ! Boot scene not created (cancelled)");
                return;
            }

            // Default objects = Main Camera + Directional Light.
            var scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);

            var camera = Object.FindAnyObjectByType<Camera>();
            if (camera != null)
            {
                camera.clearFlags = CameraClearFlags.SolidColor;
                camera.backgroundColor = new Color(1f, 0.95f, 0.88f);
            }

            var app = new GameObject("App");
            app.AddComponent<AppBootstrap>();
            app.AddComponent<BootDiagnostics>();

            Directory.CreateDirectory(Path.GetDirectoryName(BootScenePath));
            EditorSceneManager.SaveScene(scene, BootScenePath);
            log.AppendLine($"  + Created {BootScenePath}");
        }

        static void AddBootSceneToBuild(StringBuilder log)
        {
            var scenes = new List<EditorBuildSettingsScene> { new EditorBuildSettingsScene(BootScenePath, true) };
            foreach (var existing in EditorBuildSettings.scenes)
            {
                if (existing.path != BootScenePath)
                {
                    // Keep other scenes listed but disabled (e.g. the template's SampleScene).
                    scenes.Add(new EditorBuildSettingsScene(existing.path, false));
                }
            }

            EditorBuildSettings.scenes = scenes.ToArray();
            log.AppendLine("  + Boot scene is scene 0 in the build list");
        }
    }
}
