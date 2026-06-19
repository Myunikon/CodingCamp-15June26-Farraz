# Requirements Document

## Introduction

Meridian Life Dashboard is a vanilla JavaScript single-page productivity application. It runs entirely in the browser with no build tools, no external frameworks, and no server — all state is persisted in `localStorage`. The app is structured as a bento-grid dashboard with five integrated features: a live clock and contextual greeting, a circular Pomodoro focus timer, an advanced to-do list, a quick-links bookmark manager, and a light/dark theme engine.

---

## Glossary

- **Dashboard**: The full single-page application rendered at `index.html`.
- **Clock**: The live time display element showing `HH:MM:SS` in the top rail.
- **Greeting**: The time-of-day text label rendered above the clock.
- **Timer**: The Pomodoro focus countdown component in the right column.
- **Ring**: The SVG circular progress indicator that surrounds the timer display.
- **Task**: A single to-do item stored in the task list.
- **Task_List**: The ordered collection of tasks rendered in the Tasks panel.
- **Task_Store**: The `localStorage` entry under key `dashboard_todos` that persists the task array.
- **Link**: A bookmark object with a `title` and `url` field stored in the links array.
- **Links_Grid**: The visual grid of quick-link buttons rendered in the Links panel.
- **Links_Store**: The `localStorage` entry under key `dashboard_links` that persists the links array.
- **Theme_Store**: The `localStorage` entry under key `dashboard_theme` that persists the active theme.
- **Sort_Mode**: The currently active sort strategy for the Task_List — one of `status`, `alpha`, or `created`.
- **Favicon**: A small icon image fetched from Google's favicon service for a given domain.
- **Letter_Badge**: A fallback icon element displaying the uppercased first character of a Link title.
- **Edit_Modal**: The dialog element used to edit a Task's text.
- **Links_Modal**: The dialog element used to add and delete Links.
- **Screen_Reader**: Any assistive technology that consumes ARIA live regions and labels.
- **SR_Region**: The visually-hidden `<p>` element with `aria-live="polite"` that announces Timer state.

---

## Requirements

### Requirement 1: Dynamic Greeting

**User Story:** As a user, I want a contextual greeting based on the current hour, so that the dashboard feels personalised to my time of day.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Greeting SHALL display "Good morning" for hours 05:00–11:59.
2. WHEN the Dashboard loads, THE Greeting SHALL display "Good afternoon" for hours 12:00–16:59.
3. WHEN the Dashboard loads, THE Greeting SHALL display "Good evening" for hours 17:00–21:59.
4. WHEN the Dashboard loads, THE Greeting SHALL display "Good night" for hours 22:00–04:59.
5. WHEN the hour changes while the Dashboard is open, THE Greeting SHALL update to the greeting text that corresponds to the new hour without a page reload.

---

### Requirement 2: Live Clock

**User Story:** As a user, I want a live clock that updates every second, so that I can glance at the current time without leaving the app.

#### Acceptance Criteria

1. THE Clock SHALL display the current local time in `HH:MM:SS` format using zero-padded two-digit values.
2. THE Clock SHALL update its displayed time exactly once per second.
3. THE Clock SHALL display the current date in the format `<Weekday>, <Month> <Day>, <Year>` (e.g., "Monday, June 16, 2025") below the time.
4. WHEN the Dashboard loads, THE Clock SHALL render the correct time immediately before the first one-second tick interval fires.

---

### Requirement 3: Pomodoro Focus Timer — Duration Selection

**User Story:** As a user, I want to choose a session duration before starting the timer, so that I can match the focus interval to my work style.

#### Acceptance Criteria

1. THE Timer SHALL offer three preset durations: 25 minutes, 50 minutes, and 90 minutes, each as a selectable chip button.
2. WHEN a preset chip is selected, THE Timer SHALL set the countdown to that duration in minutes × 60 seconds and display it as `MM:SS`.
3. THE Timer SHALL accept a custom duration entered as a whole number of minutes between 1 and 999 in the custom-input field.
4. WHEN the user confirms a custom duration (by pressing Enter or removing focus from the input), THE Timer SHALL set the countdown to that value in minutes × 60 seconds.
5. IF the custom-input value is empty or less than 1 when confirmed, THEN THE Timer SHALL clear the input and leave the previously active duration unchanged.
6. WHEN a preset chip is activated, THE Timer SHALL clear any value in the custom-input field and mark that chip as the active selection.
7. WHEN a custom duration is applied, THE Timer SHALL deactivate all preset chips so that no chip appears selected.
8. WHILE the Timer is running, THE Timer SHALL disable all preset chips and the custom-input field so that the duration cannot be changed mid-session.

---

### Requirement 4: Pomodoro Focus Timer — Countdown Behaviour

**User Story:** As a user, I want to start, pause, and reset the countdown, so that I can control my focus sessions flexibly.

#### Acceptance Criteria

1. WHEN the Start button is activated, THE Timer SHALL begin counting down from the current `pomoSecondsLeft` value, decrementing by one second per tick.
2. WHEN the Pause button is activated during a running countdown, THE Timer SHALL stop the countdown and retain the remaining seconds.
3. WHEN the Reset button is activated, THE Timer SHALL stop any running countdown, restore `pomoSecondsLeft` to the full configured duration, re-render the Ring and time display, and set the status label to "Ready".
4. WHEN the countdown reaches zero, THE Timer SHALL stop automatically, set the status label to "Done!", and display an alert notification with the message "Focus session complete. Take a break!".
5. WHILE the countdown is running, THE Timer SHALL update the Ring's `stroke-dashoffset` each tick so that the arc represents the ratio of remaining seconds to total seconds.
6. WHILE the countdown is at or below 300 seconds and above 0, THE Ring SHALL apply the danger colour class.
7. WHEN the countdown reaches zero, THE Ring SHALL remove the danger colour class.

---

### Requirement 5: Pomodoro Focus Timer — Accessibility

**User Story:** As a screen-reader user, I want timer state announced automatically, so that I can track my focus session without watching the screen.

#### Acceptance Criteria

1. WHEN the Timer display updates each tick, THE SR_Region SHALL update its text content to reflect the current `MM:SS` value.
2. WHEN the Timer status changes (Running, Paused, Done), THE Timer SHALL update the `aria-label` attribute of the Start/Pause toggle button to match the new state label.
3. THE SR_Region SHALL carry `aria-live="polite"` and `aria-atomic="true"` attributes so that Screen_Reader software announces each update as a complete phrase.

---

### Requirement 6: To-Do List — Task Creation

**User Story:** As a user, I want to add new tasks via a text input, so that I can capture things I need to do.

#### Acceptance Criteria

1. WHEN the task form is submitted with non-empty text, THE Task_List SHALL prepend a new Task with a unique ID, the trimmed input text, `completed: false`, and an ISO-8601 `createdAt` timestamp.
2. WHEN a Task is added successfully, THE Task_List SHALL persist the updated array to Task_Store.
3. WHEN a Task is added successfully, THE task input field SHALL be cleared.
4. IF the task input is empty or contains only whitespace when the form is submitted, THEN THE Task_List SHALL display the error message "Task cannot be empty." in the field error region without adding a Task.
5. IF the normalised (trimmed, lowercased) text of the submitted task matches the normalised text of any existing Task, THEN THE Task_List SHALL display the error message "That task already exists." and not add a duplicate Task.
6. WHEN the user types in the task input field, THE Task_List SHALL clear any visible error message.

---

### Requirement 7: To-Do List — Task Display and Animation

**User Story:** As a user, I want tasks to appear with smooth animations, so that the UI feels responsive and polished.

#### Acceptance Criteria

1. WHEN the Task_List renders, THE Task_List SHALL display an empty-state illustration and message when no tasks exist.
2. WHEN tasks are present, THE Task_List SHALL hide the empty-state element.
3. WHEN a new Task item is inserted into the DOM, THE Task_List SHALL apply a staggered `fadeUp` entry animation, with each item's delay derived from its visual index.
4. WHEN a Task is deleted, THE Task_List SHALL apply the `shrinkOut` exit animation to the item before removing it from the DOM and re-rendering.
5. WHEN a Task is marked complete, THE Task_List SHALL apply strikethrough styling and reduced opacity to the task text.

---

### Requirement 8: To-Do List — Sorting

**User Story:** As a user, I want to sort my task list in different ways, so that I can focus on what matters most.

#### Acceptance Criteria

1. THE Task_List SHALL support three Sort_Modes: `status` (incomplete first), `alpha` (A–Z by task text), and `created` (newest first by `createdAt` timestamp).
2. WHEN a sort button is activated, THE Task_List SHALL immediately re-render the list using the newly selected Sort_Mode.
3. WHEN a sort button is activated, THE Task_List SHALL mark that button as active and deactivate the previously active button, updating `aria-pressed` accordingly.
4. WHEN the Dashboard loads, THE Task_List SHALL render using the `status` Sort_Mode as the default.

---

### Requirement 9: To-Do List — Task Editing

**User Story:** As a user, I want to edit a task's text after creation, so that I can correct mistakes or refine what I wrote.

#### Acceptance Criteria

1. WHEN the edit button for a Task is activated, THE Edit_Modal SHALL open pre-populated with that Task's current text.
2. WHEN the user double-clicks a task's text label, THE Edit_Modal SHALL open pre-populated with that Task's current text.
3. WHEN the edit form is submitted with non-empty text, THE Task_List SHALL update the matching Task's text to the trimmed submitted value, persist the change to Task_Store, and close the Edit_Modal.
4. IF the edit input is empty when the edit form is submitted, THEN THE Edit_Modal SHALL display the error message "Task cannot be empty." and not apply the update.
5. IF the normalised edited text matches the normalised text of any other existing Task, THEN THE Edit_Modal SHALL display the error message "That task already exists." and not apply the update.
6. WHEN the Edit_Modal close button is activated, THE Edit_Modal SHALL close without saving changes.
7. WHEN the user clicks the backdrop area outside the Edit_Modal, THE Edit_Modal SHALL close without saving changes.

---

### Requirement 10: To-Do List — Task Completion and Deletion

**User Story:** As a user, I want to mark tasks complete and delete them, so that I can track progress and keep my list clean.

#### Acceptance Criteria

1. WHEN the checkbox of a Task is toggled, THE Task_List SHALL invert the `completed` field of that Task and persist the updated array to Task_Store.
2. WHEN a Task's `completed` field is `true`, THE Task_List SHALL move it below all incomplete tasks when Sort_Mode is `status`.
3. WHEN the delete button for a Task is activated, THE Task_List SHALL animate the item out, then remove it from the Task array, persist the updated array to Task_Store, and re-render.

---

### Requirement 11: To-Do List — Persistence

**User Story:** As a user, I want my tasks to survive page reloads, so that I don't lose my list when I close the browser tab.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Task_List SHALL load the persisted task array from Task_Store and render it.
2. IF Task_Store is empty or absent, THEN THE Task_List SHALL initialise with an empty array and show the empty state.
3. WHEN any mutation (add, edit, toggle, delete) occurs, THE Task_List SHALL write the updated array to Task_Store before re-rendering.

---

### Requirement 12: Quick Links Manager — Link Display

**User Story:** As a user, I want to see my saved bookmarks as a visual grid, so that I can open frequently-used sites quickly.

#### Acceptance Criteria

1. WHEN the Dashboard loads with no Links_Store entry, THE Links_Grid SHALL populate with three default starter links: GitHub, MDN, and Excalidraw, and persist them to Links_Store.
2. WHEN Links_Store contains saved links, THE Links_Grid SHALL render one link button per entry using the stored title and URL.
3. WHEN rendering a link button, THE Links_Grid SHALL attempt to display the Favicon for the link's domain using `https://www.google.com/s2/favicons?sz=32&domain=<hostname>`.
4. IF the Favicon image fails to load, THEN THE Links_Grid SHALL replace the broken image with a Letter_Badge displaying the uppercased first character of the link's title.
5. IF a stored URL cannot be parsed as a valid URL, THEN THE Links_Grid SHALL render a Letter_Badge instead of attempting a Favicon fetch.
6. WHEN rendering link buttons, THE Links_Grid SHALL apply a staggered `fadeUp` entry animation based on each button's index.
7. EACH link button SHALL open the target URL in a new browser tab with `rel="noopener noreferrer"`.

---

### Requirement 13: Quick Links Manager — Adding and Deleting Links

**User Story:** As a user, I want to add and remove bookmarks via a modal, so that I can curate my quick-access list.

#### Acceptance Criteria

1. WHEN the Manage button is activated, THE Links_Modal SHALL open.
2. WHEN the add-link form inside the Links_Modal is submitted, THE Links_Grid SHALL validate that both the title and URL fields are non-empty.
3. IF either the title or URL field is empty on submission, THEN THE Links_Modal SHALL display the error message "Both title and URL are required." without adding a Link.
4. IF the submitted URL string is not a parseable valid URL, THEN THE Links_Modal SHALL display the error message "Enter a valid URL (include https://)." without adding a Link.
5. WHEN a valid Link is submitted, THE Links_Grid SHALL append the new Link to the links array, persist it to Links_Store, clear both form inputs, and re-render the grid and modal list.
6. WHEN the delete button for a Link in the modal list is activated, THE Links_Grid SHALL remove that Link from the array, persist the updated array to Links_Store, and re-render both the grid and modal list.
7. WHEN the Links_Modal close button is activated, THE Links_Modal SHALL close.
8. WHEN the user clicks the backdrop area outside the Links_Modal, THE Links_Modal SHALL close.
9. WHEN the user types in the title or URL input, THE Links_Modal SHALL clear any visible error message.

---

### Requirement 14: Theme Engine — Toggle

**User Story:** As a user, I want to switch between light and dark themes, so that I can match the dashboard to my environment or preference.

#### Acceptance Criteria

1. WHEN the theme toggle button is activated, THE Dashboard SHALL switch from `light` theme to `dark` theme if the current theme is `light`.
2. WHEN the theme toggle button is activated, THE Dashboard SHALL switch from `dark` theme to `light` theme if the current theme is `dark`.
3. WHEN the active theme is `dark`, THE Dashboard SHALL display the toggle label as "Light".
4. WHEN the active theme is `light`, THE Dashboard SHALL display the toggle label as "Dark".
5. WHEN the theme changes, THE Dashboard SHALL persist the new theme value to Theme_Store.
6. WHEN the theme changes, THE Dashboard SHALL apply the transition defined by CSS design tokens so that the colour change animates smoothly over 220ms.

---

### Requirement 15: Theme Engine — Initialisation

**User Story:** As a user, I want my theme preference remembered across sessions and auto-detected on first visit, so that the dashboard is never jarring to open.

#### Acceptance Criteria

1. WHEN the Dashboard loads and Theme_Store contains a saved value, THE Dashboard SHALL apply that stored theme without referencing the system preference.
2. WHEN the Dashboard loads and Theme_Store is absent or null, THE Dashboard SHALL apply `dark` theme if the system's `prefers-color-scheme` is `dark`, otherwise apply `light` theme.
3. WHEN the Dashboard loads, THE Dashboard SHALL apply the initial theme before rendering any other content to prevent a flash of the wrong theme.

---

### Requirement 16: Accessibility and Reduced Motion

**User Story:** As a user with accessibility needs, I want the dashboard to respect my system settings and provide proper labelling, so that I can use it effectively regardless of ability.

#### Acceptance Criteria

1. THE Dashboard SHALL provide descriptive `aria-label` attributes on all icon-only interactive elements (buttons, checkboxes).
2. THE Task_List SHALL expose the task list container with `aria-live="polite"` so that Screen_Reader software is notified when task items change.
3. WHEN the `prefers-reduced-motion: reduce` media query is active, THE Dashboard SHALL override all CSS `animation-duration` and `transition-duration` values to `0.01ms` so that animations are effectively instant.
4. THE Dashboard SHALL render all sort buttons with `aria-pressed` set to `"true"` for the active sort and `"false"` for inactive sorts.
5. THE Timer duration picker SHALL be wrapped in a `role="group"` with an `aria-label` describing its purpose so that Screen_Reader software provides context when navigating the controls.
