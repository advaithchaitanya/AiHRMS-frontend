<!-- Purpose: Requirements that wait for the later UI rework. They come from the portal audit of 2026-12-17 (audit group 5, phone width). -->
# Requirements for the UI rework

These audit items were left out of the audit fixes on purpose. The UI rework must cover them. "Phone width" means 375 px.

| Audit item | Today | Required | How to check |
|---|---|---|---|
| 22 (medium) | In the employee, department and other setup tables, the status, the department and the row actions are off-screen until the table is scrolled sideways, and nothing hints at that. | The status and the row actions can be reached at phone width without finding a hidden scroll, or the table clearly shows that there is more to the side. | Open Employees and Departments at 375 px. |
| 30 (low) | A very long name without spaces (about 70 letters) pushes the employee profile sideways. Normal names fit. | A name of any allowed length wraps, and the page never scrolls sideways. | Open the profile of an employee with such a name at 375 px. |
| 31 (low) | The edit, archive and remove icons are smaller than 32 px, so they are hard to tap. | Icon buttons have a tap area that is comfortable on a phone: at least 32 px, and 44 px where there is room. | Open any setup table at 375 px. |
