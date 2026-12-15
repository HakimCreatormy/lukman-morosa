// Applies app-wide runtime settings once, as early as possible.
// Lives on the "App" object in the Boot scene and survives scene loads.

using UnityEngine;

namespace PawHaus.Core
{
    [DisallowMultipleComponent]
    public sealed class AppBootstrap : MonoBehaviour
    {
        static AppBootstrap s_Instance;

        void Awake()
        {
            // Keep exactly one bootstrap alive across scene changes.
            if (s_Instance != null && s_Instance != this)
            {
                Destroy(gameObject);
                return;
            }

            s_Instance = this;
            DontDestroyOnLoad(gameObject);

            // Android ignores vSync for frame pacing, so drive the rate explicitly.
            QualitySettings.vSyncCount = 0;
            Application.targetFrameRate = AppInfo.BuilderTargetFrameRate;
        }
    }
}
