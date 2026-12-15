// Single place for app identity values used by both runtime and editor code.
// Change the display name here; the editor setup copies it into Player Settings.

namespace PawHaus.Core
{
    public static class AppInfo
    {
        /// <summary>Name shown on the home screen and inside the app.</summary>
        public const string DisplayName = "PawHaus AR";

        /// <summary>Frame rate target for menus and the 3D builder.</summary>
        public const int BuilderTargetFrameRate = 60;
    }
}
