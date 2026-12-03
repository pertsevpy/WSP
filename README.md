# WSP User Scripts
These scripts will be useful for those who are forced to use WPS.
If you accidentally found this repository, you don’t need it.

Use Tampermonkey or a similar plugin for your browser.


## Verified on WSP V37.0.0.25

### WSP_pageoperator_ui.user.js
User interface improvements for the WSP operator page: the event feed font size has been increased, the tile size has been fixed, the option to collapse the alarm list, clicking on the feed opens the card, tooltips, a connection indicator to the PCN, tab memory in the modal window (object card), "hide test" when refreshing/opening the page.
The old WSP_pageoperator script will now be split into several scripts; the user interface improvements will be in this script.

### WSP_more_events.user.js
The "Additional Events" button in the WSP object card (requesting the log for 14 days).
This part of the functionality was moved from the old version of WSP_pageoperator.

### WSP_sync_object_names.user.js
"Synchronization" of object names: copy the "object name" to the "custom name" for all cards.

### WSP_user_sync.user.js
Adds a button for synchronizing pinned user objects on the "Access Manager" page.
Updated version of WSP_pagemanageraccess.user.js for WSP V37.*