// Milestone 1 test screen. Proves on a real phone that:
//  - the app builds, launches and stays in portrait inside the safe area,
//  - the new Input System receives touches,
//  - AR Foundation + ARCore are wired up (ARCore support and install state),
//  - the frame rate target is met.
// It will become a hidden developer panel once the real Home screen exists.

using System.Collections;
using System.Collections.Generic;
using System.Text;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.UI;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;
using PawHaus.Core;

namespace PawHaus.Diagnostics
{
    [DisallowMultipleComponent]
    public sealed class BootDiagnostics : MonoBehaviour
    {
        static readonly Color k_Background = new Color(1f, 0.95f, 0.88f);   // warm cream
        static readonly Color k_Ink = new Color(0.27f, 0.2f, 0.17f);          // cocoa brown
        static readonly Color k_Accent = new Color(0.95f, 0.55f, 0.42f);      // salmon
        static readonly Color k_ButtonText = Color.white;

        Text m_StatusText;
        Text m_TapText;
        Text m_FpsText;
        Button m_InstallButton;
        Button m_RecheckButton;

        string m_ArStatus = "Checking ARCore...";
        string m_DepthStatus = "Unknown";
        bool m_IsChecking;
        int m_TapCount;
        float m_FpsSmoothed;

        void Start()
        {
            BuildUi();
            StartCoroutine(CheckArSupport());
        }

        void Update()
        {
            CountTaps();
            UpdateFps();
        }

        void BuildUi()
        {
            DiagnosticsUi.EnsureEventSystem();
            var content = DiagnosticsUi.CreateScreen(transform, "DiagnosticsCanvas", k_Background);

            DiagnosticsUi.CreateText(content, AppInfo.DisplayName, 84, k_Ink, TextAnchor.MiddleCenter, FontStyle.Bold);
            DiagnosticsUi.CreateText(content, "Milestone 1 - device check", 40, k_Accent, TextAnchor.MiddleCenter);

            m_StatusText = DiagnosticsUi.CreateText(content, string.Empty, 36, k_Ink);
            m_TapText = DiagnosticsUi.CreateText(content, "Taps: 0  (tap anywhere)", 40, k_Ink, TextAnchor.MiddleCenter, FontStyle.Bold);
            m_FpsText = DiagnosticsUi.CreateText(content, "FPS: -", 40, k_Ink, TextAnchor.MiddleCenter);

            m_InstallButton = DiagnosticsUi.CreateButton(content, "Install Google Play Services for AR", k_Accent, k_ButtonText);
            m_InstallButton.onClick.AddListener(() => StartCoroutine(InstallArCore()));
            m_InstallButton.gameObject.SetActive(false);

            m_RecheckButton = DiagnosticsUi.CreateButton(content, "Check again", k_Ink, k_ButtonText);
            m_RecheckButton.onClick.AddListener(() => StartCoroutine(CheckArSupport()));

            RefreshStatus();
        }

        IEnumerator CheckArSupport()
        {
            if (m_IsChecking)
            {
                yield break;
            }

            m_IsChecking = true;
            m_ArStatus = "Checking ARCore...";
            RefreshStatus();

            // Asks ARCore (via AR Foundation) whether this device can run AR.
            // Needs "Initialize XR on Startup" enabled for Android in XR Plug-in Management.
            yield return ARSession.CheckAvailability();

            m_ArStatus = DescribeSessionState(ARSession.state);
            m_DepthStatus = DescribeDepthSupport();
            m_InstallButton.gameObject.SetActive(ARSession.state == ARSessionState.NeedsInstall);
            m_IsChecking = false;
            RefreshStatus();
        }

        IEnumerator InstallArCore()
        {
            m_ArStatus = "Opening install prompt...";
            RefreshStatus();

            // Shows Google's install prompt for "Google Play Services for AR".
            yield return ARSession.Install();
            yield return CheckArSupport();
        }

        static string DescribeSessionState(ARSessionState state)
        {
            switch (state)
            {
                case ARSessionState.Unsupported:
                    return "Not supported on this device. The app will use studio photo mode.";
                case ARSessionState.NeedsInstall:
                    return "Supported, but Google Play Services for AR must be installed or updated.";
                case ARSessionState.Installing:
                    return "Installing Google Play Services for AR...";
                case ARSessionState.Ready:
                case ARSessionState.SessionInitializing:
                case ARSessionState.SessionTracking:
                    return "Supported and ready.";
                case ARSessionState.CheckingAvailability:
                    return "Checking ARCore...";
                default:
                    return "Unknown (" + state + "). Is ARCore ticked in XR Plug-in Management?";
            }
        }

        static string DescribeDepthSupport()
        {
            // Depth (for pet occlusion) is only fully known once an AR session runs (Milestone 5/6).
            var descriptors = new List<XROcclusionSubsystemDescriptor>();
            SubsystemManager.GetSubsystemDescriptors(descriptors);
            if (descriptors.Count == 0)
            {
                return "No occlusion provider";
            }

            switch (descriptors[0].environmentDepthImageSupported)
            {
                case Supported.Supported:
                    return "Supported";
                case Supported.Unsupported:
                    return "Not supported";
                default:
                    return "Unknown until AR starts";
            }
        }

        void CountTaps()
        {
            // Pointer covers touchscreens on the phone and the mouse in the Editor.
            var pointer = Pointer.current;
            if (pointer != null && pointer.press.wasPressedThisFrame)
            {
                m_TapCount++;
                m_TapText.text = $"Taps: {m_TapCount}  (tap anywhere)";
            }
        }

        void UpdateFps()
        {
            var dt = Time.unscaledDeltaTime;
            if (dt <= 0f)
            {
                return;
            }

            var fps = 1f / dt;
            m_FpsSmoothed = m_FpsSmoothed <= 0f ? fps : Mathf.Lerp(m_FpsSmoothed, fps, 0.05f);

            // Refresh the label a few times per second, not every frame.
            if (Time.frameCount % 15 == 0)
            {
                m_FpsText.text = $"FPS: {m_FpsSmoothed:0}  (target {Application.targetFrameRate})";
            }
        }

        void RefreshStatus()
        {
            var safe = Screen.safeArea;
            var sb = new StringBuilder();
            sb.AppendLine($"<b>ARCore:</b> {m_ArStatus}");
            sb.AppendLine($"<b>Depth occlusion:</b> {m_DepthStatus}");
            sb.AppendLine();
            sb.AppendLine($"<b>App:</b> v{Application.version}  (Unity {Application.unityVersion})");
            sb.AppendLine($"<b>Device:</b> {SystemInfo.deviceModel}");
            sb.AppendLine($"<b>OS:</b> {SystemInfo.operatingSystem}");
            sb.AppendLine($"<b>GPU:</b> {SystemInfo.graphicsDeviceName} ({SystemInfo.graphicsDeviceType})");
            sb.AppendLine($"<b>RAM:</b> {SystemInfo.systemMemorySize} MB");
            sb.AppendLine($"<b>Screen:</b> {Screen.width}x{Screen.height} @ {Screen.dpi:0} dpi");
            sb.Append($"<b>Safe area:</b> x{safe.x:0} y{safe.y:0} w{safe.width:0} h{safe.height:0}");
            m_StatusText.text = sb.ToString();
        }
    }
}
