using SharedViews.Models;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Notifications;

namespace SharedViews.Notifications;

public class ViewFileSavedNotification : SavedNotification<ViewFile>
{
	public ViewFileSavedNotification(ViewFile target, EventMessages messages)
		: base(target, messages)
	{
	}
}
