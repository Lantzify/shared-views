namespace SharedViews.Helpers;

/// <summary>The path rule (SPEC R2) for a path as the caller wrote it. It only splits and refuses; it never says a path exists or is safe to open.</summary>
internal static class ViewPath
{
	private const string PartialsFolder = "Partials";

	/// <summary>
	/// The names in a path, to be looked up one by one among a folder's real entries, never handed to the file system.
	/// Empty for the Views root. Null when a name is empty (a single leading or trailing separator is fine), is <c>.</c> or <c>..</c>,
	/// holds a character no file name may hold (<c>:</c> included), or is Partials as the first name.
	/// </summary>
	public static string[]? Parse(string? path)
	{
		if (path is null)
		{
			return null;
		}

		var parts = path.Split('/', '\\');
		var start = parts[0].Length == 0 ? 1 : 0;
		var end = parts.Length > start && parts[^1].Length == 0 ? parts.Length - 1 : parts.Length;
		var names = parts[start..end];
		return names.Any(IsRefusedName) || (names.Length > 0 && IsPartials(names[0])) ? null : names;
	}

	public static bool IsPartials(string name) => name.Equals(PartialsFolder, StringComparison.OrdinalIgnoreCase);

	public static bool IsViewFile(string name) => name.EndsWith(".cshtml", StringComparison.OrdinalIgnoreCase);

	private static bool IsRefusedName(string name) =>
		name.Length == 0 || name is "." or ".." || name.Contains(':') || name.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0;
}
