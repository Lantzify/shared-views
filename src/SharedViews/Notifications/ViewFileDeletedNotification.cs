using SharedViews.Models;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Notifications;

namespace SharedViews.Notifications;

public class ViewFileDeletedNotification : DeletedNotification<ViewFile>
{
	public ViewFileDeletedNotification(ViewFile target, EventMessages messages)
		: base(target, messages)
	{
	}
}
