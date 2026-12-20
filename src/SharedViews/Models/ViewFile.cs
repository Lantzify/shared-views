using File = Umbraco.Cms.Core.Models.File;

namespace SharedViews.Models;

/// <summary>A .cshtml file under Views.</summary>
public class ViewFile : File
{
	public ViewFile(string path, Func<File, string?>? getFileContent = null)
		: base(path, getFileContent)
	{
	}
}
