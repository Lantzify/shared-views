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

	/// <summary>One name and nothing else, as <see cref="Parse"/> reads it under a folder that isn't Partials. Windows drops a trailing dot or space, so such a name would not be the name asked for.</summary>
	public static bool IsName(string name) =>
		Parse($"_/{name}") is ["_", var single] && single == name && !name.EndsWith('.') && !name.EndsWith(' ');

	/// <summary>The names of a real path (the file system's separators) or an API path.</summary>
	public static string[] Names(string path) => path.Split(['/', '\\'], StringSplitOptions.RemoveEmptyEntries);

	/// <summary>A real path in the API's form without the leading slash, as the audit log writes it.</summary>
	public static string Slashes(string path) => string.Join('/', Names(path));

	/// <summary>Names in the API's form, <c>/a/b</c>.</summary>
	public static string Virtual(IEnumerable<string> names) => "/" + string.Join('/', names);

	/// <summary>A real path in the API's form, <c>/a/b</c>.</summary>
	public static string VirtualOf(string path) => Virtual(Names(path));

	public static bool IsPartials(string name) => name.Equals(PartialsFolder, StringComparison.OrdinalIgnoreCase);

	public static bool IsViewFile(string name) => name.EndsWith(".cshtml", StringComparison.OrdinalIgnoreCase);

	private static bool IsRefusedName(string name) =>
		name.Length == 0 || name is "." or ".." || name.Contains(':') || name.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0;
}
