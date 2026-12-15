// Shrinks a full-screen RectTransform so its content avoids notches,
// punch-hole cameras and the gesture bar. Put it on the root panel of each screen.

using UnityEngine;

namespace PawHaus.UI
{
    [RequireComponent(typeof(RectTransform))]
    public sealed class SafeAreaFitter : MonoBehaviour
    {
        RectTransform m_Rect;
        Rect m_LastSafeArea;
        Vector2Int m_LastScreenSize;

        void Awake()
        {
            m_Rect = (RectTransform)transform;
            Apply();
        }

        void Update()
        {
            // Safe area can change on rotation or when the window resizes.
            if (Screen.safeArea != m_LastSafeArea ||
                Screen.width != m_LastScreenSize.x ||
                Screen.height != m_LastScreenSize.y)
            {
                Apply();
            }
        }

        void Apply()
        {
            m_LastSafeArea = Screen.safeArea;
            m_LastScreenSize = new Vector2Int(Screen.width, Screen.height);

            if (Screen.width <= 0 || Screen.height <= 0)
            {
                return;
            }

            var min = m_LastSafeArea.position;
            var max = m_LastSafeArea.position + m_LastSafeArea.size;
            min.x /= Screen.width;
            min.y /= Screen.height;
            max.x /= Screen.width;
            max.y /= Screen.height;

            m_Rect.anchorMin = min;
            m_Rect.anchorMax = max;
            m_Rect.offsetMin = Vector2.zero;
            m_Rect.offsetMax = Vector2.zero;
        }
    }
}
