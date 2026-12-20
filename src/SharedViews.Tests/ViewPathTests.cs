using NUnit.Framework;
using SharedViews.Helpers;

namespace SharedViews.Tests;

public class ViewPathTests
{
	[TestCase("Shared/_Layout.cshtml", new[] { "Shared", "_Layout.cshtml" })]
	[TestCase("/Shared/_Layout.cshtml", new[] { "Shared", "_Layout.cshtml" })]
	[TestCase("\\Shared\\DisplayTemplates", new[] { "Shared", "DisplayTemplates" })]
	[TestCase("Shared/DisplayTemplates\\DateTime.cshtml", new[] { "Shared", "DisplayTemplates", "DateTime.cshtml" })]
	[TestCase("Shared/", new[] { "Shared" })]
	[TestCase("/Views/Shared", new[] { "Views", "Shared" })]
	[TestCase("PartialsX/a.cshtml", new[] { "PartialsX", "a.cshtml" })]
	public void R2_a_path_is_split_into_its_names_on_both_separators(string path, string[] names) =>
		Assert.That(ViewPath.Parse(path), Is.EqualTo(names));

	[TestCase("")]
	[TestCase("/")]
	[TestCase("\\")]
	public void R2_the_Views_root_has_no_names(string path) =>
		Assert.That(ViewPath.Parse(path), Is.Empty);

	[TestCase(".")]
	[TestCase("..")]
	[TestCase("./Shared")]
	[TestCase("Shared/./_Layout.cshtml")]
	[TestCase("Shared/../Home.cshtml")]
	[TestCase("../Views/Shared/_Layout.cshtml")]
	[TestCase("Shared/../../Views/Shared/_Layout.cshtml")]
	public void R2_dot_segments_are_refused_not_resolved(string path) =>
		Assert.That(ViewPath.Parse(path), Is.Null);

	[TestCase("Shared//")]
	[TestCase("//Shared")]
	[TestCase("Shared//_Layout.cshtml")]
	[TestCase("Shared\\\\x")]
	[TestCase("Shared/\\")]
	public void R2_an_empty_name_is_refused_beyond_one_leading_and_one_trailing_separator(string path) =>
		Assert.That(ViewPath.Parse(path), Is.Null);

	[TestCase("Partials::$INDEX_ALLOCATION")]
	[TestCase("Partials:$I30:$INDEX_ALLOCATION/nav.cshtml")]
	[TestCase("C:/Windows/win.cshtml")]
	[TestCase("./C:/Windows")]
	[TestCase("\\\\.\\C:\\Windows")]
	[TestCase("Shared/a:b")]
	[TestCase("Shared/a\0b")]
	public void R2_a_name_with_a_character_no_file_name_may_hold_is_refused(string path) =>
		Assert.That(ViewPath.Parse(path), Is.Null);

	[TestCase("Partials")]
	[TestCase("partials/nav.cshtml")]
	[TestCase("PARTIALS\\blockgrid")]
	[TestCase("/Partials/blockgrid/default.cshtml")]
	public void R2_Partials_as_the_first_name_is_refused_in_any_casing(string path) =>
		Assert.That(ViewPath.Parse(path), Is.Null);

	[Test]
	public void R2_no_path_is_refused_as_missing() =>
		Assert.That(ViewPath.Parse(null), Is.Null);

	[TestCase("_Layout.cshtml", true)]
	[TestCase("_LAYOUT.CSHTML", true)]
	[TestCase("notes.txt", false)]
	[TestCase("_Layout.cshtml.bak", false)]
	public void R3_only_cshtml_is_a_view_file(string name, bool expected) =>
		Assert.That(ViewPath.IsViewFile(name), Is.EqualTo(expected));

	[TestCase("Partials", true)]
	[TestCase("PARTIALS", true)]
	[TestCase("PartialsX", false)]
	public void R2_Partials_is_matched_in_any_casing(string name, bool expected) =>
		Assert.That(ViewPath.IsPartials(name), Is.EqualTo(expected));
}
