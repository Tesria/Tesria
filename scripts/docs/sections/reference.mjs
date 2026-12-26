// Troubleshooting, FAQ, Glossary, Release notes, Security, License and
// credits (dev-plan 10.5), rewritten to the rules of 2026-09-23
// (WRITING.md, the pilot pages). Text pages: what they describe is pictured
// on the pages they link to.
//
// Facts checked 2026-09-24 against docs/tls-and-lan-access.md,
// docs/backup-recovery.md, docs/security.md, SECURITY.md, NOTICE, LICENSE,
// deploy/Caddyfile, deploy/backup/common.sh (15 minutes, doubling, at most 6
// hours), SiteSettings (lockout 5 tries, 1 to 15 minutes; 10 sign-in
// attempts a minute), AuthEndpoints (sessions 14 days idle, 90 at most; the
// 5 minute password window), AdminEndpoints (who may turn off whose
// two-factor), ExportEndpoints (the renderer message), alertKinds.ts, the
// Backups tab's states (AdminBackupsPage), the email settings
// (AdminSettingsPage), the editor's messages (CollabStatus, PageEditor), and
// the live content kinds registered in Program.cs (twelve).
//
// Left out as unconfirmed: team sizes a server suits.
//
// Release notes checked 2026-09-24 against docs/CHANGELOG.md's 0.5.0 section,
// AppVersion (where the version is shown), ApiTokenEndpoints (30, 90, 365
// days or never; 90 by default) and InstancePermissions (the two new rights).

export const shots = []

/**
 * The release notes page for the builds before 0.5 was called "Tesria 0.2",
 * a number that was never released. It becomes the 0.5 page rather than
 * sitting beside it.
 */
export async function prepare({ author }) {
  const space = await author.call('GET', '/api/spaces/DOCS')
  const tree = await author.call('GET', `/api/pages/tree?spaceId=${space.id}`)
  const notes = tree.find((n) => n.title === 'Release notes')
  const old = notes?.children?.find((n) => n.title === 'Tesria 0.2')
  if (!old || notes.children.some((n) => n.title === 'Tesria 0.5')) return {}
  const current = await author.call('GET', `/api/pages/${old.id}`)
  await author.call('PUT', `/api/pages/${old.id}`, {
    title: 'Tesria 0.5', contentJson: current.contentJson, changeComment: 'Renamed for the 0.5 release',
    baseVersion: current.currentVersionNumber,
  })
  console.log('  renamed Tesria 0.2 to Tesria 0.5')
  return {}
}

/** Release notes newest first; a new page lands at the end, so it is moved up. */
export async function cleanup({ author }) {
  const space = await author.call('GET', '/api/spaces/DOCS')
  const tree = await author.call('GET', `/api/pages/tree?spaceId=${space.id}`)
  const notes = tree.find((n) => n.title === 'Release notes')
  if (!notes) return
  const version = (title) => (title.match(/^Tesria (\d+)\.(\d+)$/) ?? []).slice(1).map(Number)
  const newer = (a, b) => { const [x, y] = [version(a.title), version(b.title)]; return (y[0] - x[0]) || (y[1] - x[1]) }
  const wanted = [...notes.children].filter((n) => version(n.title).length).sort(newer)
  for (const [index, page] of wanted.entries()) {
    const kids = (await author.call('GET', `/api/pages/tree?spaceId=${space.id}`)).find((n) => n.id === notes.id).children
    if (kids[index]?.id === page.id) continue
    await author.call('PUT', `/api/pages/${page.id}/move`, { parentPageId: notes.id, index })
    console.log(`  moved ${page.title} to position ${index + 1} of Release notes`)
  }
}

export async function build({ top, page, doc, p, h, text, bold, italic, code, ul, ol, li, panel, codeBlock, live, expand, toc, pageLink, adminAt }) {
  const b = (t) => text(t, bold)
  const c = (t) => text(t, code)
  const i = (t) => text(t, italic)
  const q = (question, ...answer) => expand(question, ...answer)
  /** A glossary entry: the term in bold, then what it means. */
  const term = (t, ...rest) => li(p(b(t), ': ', ...rest))

  // ======================================================== Troubleshooting
  await page('Troubleshooting', null, doc(
    p('Something is not working. This page is organized by what you see, such as a warning in the address bar or an email that never comes, and for each one explains the usual causes and what to do about them, most likely first.'),
    panel('note', p(b('Throughout this page, '), c('your-server'), b(' stands for your server’s address:'), ' whatever you type into the browser to open Tesria, without ', c('https://'), '. Commands that start with ', c('docker compose'), ' are typed in a terminal on the computer that runs Tesria, in the Tesria folder.')),
    h(2, 'Two checks that answer most questions'),
    ol(
      li(p(b('Is Tesria running?'), ' Open ', c('https://your-server/api/health'), '. If it answers with a line that includes ', c('"status":"ok"'), ', Tesria itself is fine and the problem is somewhere between it and you. If nothing answers, see ', i('The page will not load at all'), ', below.')),
      li(p(b('Are all its parts running?'), ' Tesria is several programs working together, each in its own container. On the server, run ', c('docker compose ps'), '. Each should say ', c('running'), ' (or ', c('Up'), '), and those with a health check ', c('healthy'), '. One that says ', c('restarting'), ' or ', c('exited'), ' is where to look.')),
    ),
    toc(),

    // ---------------------------------------------------------- in the browser
    h(2, 'Opening Tesria'),

    h(3, 'The address bar says “Not secure”, or the browser warns before opening Tesria'),
    p('The browser does not trust the certificate your server showed it. The connection is still encrypted; the browser just cannot confirm who issued the certificate. The usual causes:'),
    ul(
      li(p(b('This device has not been told to trust your server yet.'), ' A Tesria on your own network makes its own certificate, which no browser trusts until you say so, once on each device. ', pageLink('Trusting the local certificate'), ' walks you through it in about three minutes.')),
      li(p(b('You opened Tesria by a number,'), ' such as 192.168.1.50. Certificates are issued for names, so a number keeps warning even on a device that trusts the server. Open it by its name instead, such as ', c('studio.local'), ': see ', pageLink('Opening Tesria by name'), '.')),
      li(p(b('The browser still remembers the old answer.'), ' Quit it completely and open it again. Closing the window is not always enough: in Chrome or Edge, type ', c('chrome://restart'), ' or ', c('edge://restart'), ' into the address bar; in Safari, press ', b('⌘ Q'), '.')),
      li(p(b('Firefox keeps its own list.'), ' A device can trust your server and Firefox still not. ', pageLink('Trusting the local certificate'), ' has the extra step, under ', i('Firefox'), '.')),
      li(p(b('Every device started warning at once.'), ' The server made a new certificate authority, because the place it keeps certificates was deleted, for example by ', c('docker compose down -v'), ' or a move to a new machine without it. Every device needs to trust the server again. Ordinary restarts and upgrades never do this.')),
    ),
    panel('info', p(b('On a real web address,'), ' such as ', c('wiki.example.com'), ', a warning means the server could not get its free public certificate. It needs the address to point at the server, and ports 80 and 443 open to the internet. ', c('docker compose logs caddy'), ' says what went wrong. See ', pageLink('HTTPS and domains'), '.')),

    h(3, 'Tesria’s name takes a few tries to open'),
    p('You type ', c('studio.local'), ' and the browser says it cannot find the server, then it works on the second or third try. That is how names ending in ', c('.local'), ' are found: the device calls out to the whole network, “who is studio?”, and waits for the answer. Wi-Fi sometimes drops those calls, Windows asks your router first and can give up before the answer arrives, and a sleeping server answers late.'),
    p('None of it is Tesria, and all of it can be fixed: keep the server awake and, if you can, plugged in with a cable; check two router settings; or give the server a fixed address and a name your whole network knows. ', pageLink('Opening Tesria by name'), ' explains each, from easiest to most thorough.'),

    h(3, 'The page will not load at all'),
    p('The browser says it cannot reach the site, or waits and gives up.'),
    ul(
      li(p(b('Tesria is not running.'), ' Run ', c('docker compose ps'), ' on the server. If nothing is listed, or something has exited, start everything with ', c('docker compose up -d'), '.')),
      li(p(b('It is still starting.'), ' The very first start builds Tesria and sets up its database, which takes a few minutes. After a restart, give it a minute.')),
      li(p(b('Something failed to start.'), ' Read the end of its log: ', c('docker compose logs app --tail 50'), ' for Tesria itself, or the name of whichever part is not running. The last lines usually say why.')),
      li(p(b('Safari on an iPhone or iPad shows a black page, or says the server stopped responding,'), ' while other devices open Tesria fine. Before 0.8.0, Tesria offered browsers a newer kind of connection it could not actually accept, and Safari remembers the offer for a month. Clear it once: Settings, Apps, Safari, Advanced, ', b('Website Data'), ', delete your server’s entry, then close Safari completely and open Tesria again.')),
      li(p(b('docker compose up -d said '), c('service "init" didn\'t complete successfully'), b('.'), ' On a new install, a setting in ', c('.env'), ' still holds a ', c('change-me'), ' value copied from an old example file. ', c('docker compose logs init'), ' names it. Delete that line, so that Tesria makes its own, or set a long random value, then run ', c('docker compose up -d'), ' again. See ', pageLink('Security hardening'), ', under ', b('Changing a secret'), '.')),
      li(p(b('The device is on another network.'), ' A phone on mobile data, or a laptop on a guest Wi-Fi, cannot reach a server on your home or office network. Guest networks usually keep their devices apart on purpose.')),
      li(p(b('The address is wrong.'), ' Check the name, and that it starts with ', c('https://'), '.')),
    ),
    panel('note', p(b('The database keeps restarting on a new install?'), ' It was started on its own. On a new install the database waits for the backup service to be ready, and restarts until it is. Start them together: ', c('docker compose up -d'), '. See ', pageLink('Installing with Docker Compose'), '.')),

    h(3, 'The page is blank, or looks wrong after an upgrade'),
    p('A tab that was open during an upgrade can hold on to parts of the old version. Close the tab and open Tesria again, or reload while holding ', b('Shift'), ' (in Chrome, Edge and Firefox). If it is still blank, check ', c('https://your-server/api/health'), ' to see whether Tesria is running.'),

    h(3, 'Everything is read-only for a few minutes'),
    p('An administrator is restoring a backup. While a restore runs, you can read the wiki but not change it, and ', c('/api/health'), ' shows ', c('"maintenance"'), ' with the reason. It ends by itself when the restore is done. See ', pageLink('Restoring and undo'), '.'),

    // ------------------------------------------------------------- signing in
    h(2, 'Signing in'),

    h(3, '“Incorrect email or password”, with the right password'),
    p('After 5 wrong passwords in a row, the account is locked for a minute, and each wrong try after that doubles the wait, up to 15 minutes. While it is locked, even the right password is refused with the same message, so that nobody can use the message to find out whether they guessed right. Wait, and try once, carefully.'),
    p('An administrator can end it sooner: ', b('Unlock'), ' next to the account in ', ...adminAt('Users'), '. If you have simply forgotten the password, see ', pageLink('Resetting a password'), '.'),

    h(3, '“Too many attempts. Wait a minute and try again.”'),
    p('Too many sign-in attempts came from your address in the last minute: 10, by default, counting everyone who shares that address. Wait a minute. If many people sign in from one office connection, an administrator can raise the limit in ', ...adminAt('Security'), ', under ', b('Brute-Force Protection'), '.'),

    h(3, 'You lost the phone with your authenticator app'),
    ul(
      li(p(b('Use a recovery code.'), ' When Tesria asks for the six-digit code, enter one of the recovery codes you saved when you turned two-factor on. Each works once. Then set two-factor up again on your profile with your new phone. See ', pageLink('Two-factor and recovery codes'), '.')),
      li(p(b('No recovery codes?'), ' Ask an administrator to choose ', b('Turn Off Two-Factor'), ' for your account in ', ...adminAt('Users'), '. Sign in with your password, then set it up again. Only the owner can do this for an administrator, and nobody can do it for the owner, which is why the owner’s recovery codes matter most.')),
    ),

    h(3, 'Signed out after a restore'),
    p('Restoring a backup brings back the wiki as it was when the backup was taken, including who was signed in. Sessions started after that moment no longer exist. Sign in again.'),

    // ---------------------------------------------------------------- editing
    h(2, 'Writing and editing'),

    h(3, '“Offline: your changes are local until reconnected”'),
    p('The editor lost its connection to the part of Tesria that shares edits between people. Keep writing: your changes are kept in the browser and sent when the connection comes back. If it never does, ask whoever runs Tesria to check the ', c('collab'), ' container: ', c('docker compose ps collab'), ' and ', c('docker compose logs collab --tail 50'), '.'),

    h(3, '“This page changed while you were editing, so it was not published”'),
    p('Someone else, a script or an assistant updated the page after you started. Nothing is lost: their change is highlighted in your editor. Accept or reject it, then choose ', b('Update'), ' again. See ', pageLink('Changes from assistants and the API'), '.'),

    h(3, 'There is no Edit button'),
    p('You can read the page but not change it: the space, or this page, lets you view only. Ask one of the space’s administrators for edit access. See ', pageLink('Who can see a space'), ' and ', pageLink('Restrictions'), '.'),

    h(3, 'A file will not upload'),
    p('Each attachment can be up to 25 MB. For a larger video or file, share a link to it instead, or embed it from a site such as YouTube.'),

    h(3, 'An embed says the site is not allowed'),
    p('Only sites on your Tesria’s allowed list can be shown inside a page. An administrator can add one in ', ...adminAt('Settings'), ', under ', b('Embeds'), '. Meanwhile the embed shows a link that opens it.'),

    // ----------------------------------------------------------------- email
    h(2, 'Email'),

    h(3, 'Email never arrives'),
    p('Password resets, invitations, alerts and notifications all need Tesria to be able to send email. Work down this list:'),
    ol(
      li(p(b('Is sending switched on?'), ' In ', ...adminAt('Settings'), ', under ', b('Email'), ', ', b('Send Email'), ' must be ticked. When it is off, no email is even attempted.')),
      li(p(b('Send a test.'), ' Choose ', b('Send Test Email to Me'), '. It says straight away either ', i('Sent: check your inbox'), ', or ', i('Not sent'), ' with the mail server’s own reason, such as a wrong password.')),
      li(p(b('Check the port and encryption together.'), ' Port 587 goes with ', b('STARTTLS'), ', and port 465 with ', b('SSL on Connect'), '. A mismatch usually fails with a timeout.')),
      li(p(b('Check the From Address.'), ' Most mail services only send from an address or domain you have verified with them, and refuse or quietly drop anything else.')),
      li(p(b('Look in the spam folder.'), ' Mail from a new sender often lands there at first. Marking it as not spam helps the next one.')),
    ),
    p('See ', pageLink('Email (SMTP)'), ' for every setting.'),

    h(3, 'Notifications arrive in the app but not by email'),
    p('Everyone starts with notification emails off; each person chooses on their own profile, under ', b('Email Notifications'), ': immediately or as a daily digest. See ', pageLink('Email notifications'), '.'),

    // --------------------------------------------------------------- backups
    h(2, 'Backups and exports'),

    h(3, 'A backup shows “Last run failed”, “Overdue” or “Agent offline”'),
    p(...adminAt('Backups'), ' shows a card for each of Tesria’s two backup services, with a colored dot and a word for how it is doing:'),
    ul(
      li(p(b('Last run failed:'), ' the last backup did not complete. The card shows the error. Tesria tries again after 15 minutes, then waits twice as long after each further failure, up to 6 hours.')),
      li(p(b('Overdue:'), ' no backup has succeeded for longer than the schedule allows.')),
      li(p(b('Agent offline'), ' or ', b('Not reporting yet'), ': the backup service is not checking in. It may have stopped, or, on a new install, not have started yet.')),
      li(p(b('Disk nearly full:'), ' the backups are running out of room. Free some space, or keep fewer backups (see ', pageLink('Retention'), ').')),
    ),
    p('On the server, check the two services and read the end of their logs:'),
    codeBlock('bash', 'docker compose ps backup pgbackrest\ndocker compose logs backup --tail 50\ndocker compose logs pgbackrest --tail 50'),
    p('A service that is not running comes back with ', c('docker compose up -d'), '. The log’s last lines that start with ', c('ERROR'), ' say what failed. See ', pageLink('Backups and recovery'), ' for how the two services work.'),

    h(3, 'The cloud copy fails with a “not found” or name error'),
    p('Cloud storage services address a bucket in one of two ways, and Tesria has to use the one yours expects. Set ', c('OFFSITE_CLOUD_URI_STYLE'), ' in the ', c('.env'), ' file to ', c('path'), ' (for MinIO and most storage you run yourself) or ', c('host'), ' (for Backblaze and AWS), run ', c('docker compose up -d'), ', and choose ', b('Test Connection'), ' again. See ', pageLink('Offsite copies'), '.'),

    h(3, 'A network drive backup seems stuck, on a Mac'),
    p('Docker Desktop is waiting for your permission to use the folder on the network drive, and waits rather than failing. Allow it when macOS asks, or add the folder in Docker Desktop’s settings, under file sharing. See ', pageLink('Offsite copies'), '.'),

    h(3, 'PDF or HTML export says there is no export renderer'),
    p('The message ', i('This instance has no export renderer configured'), ' means the service that turns pages into PDF and HTML files is not running on this server. It runs by default, so check it, and read the end of its log to see why it stopped:'),
    codeBlock('bash', 'docker compose ps\ndocker compose logs pdf --tail 50'),
    p('A service that is not running comes back with ', c('docker compose up -d'), '. Meanwhile, Markdown exports work.'),

    h(3, 'An export option is missing'),
    p('Either your role may not export (an administrator can change that in ', ...adminAt('Roles'), '), or this space has turned that kind of export off. See ', pageLink('Turning exports off'), '.'),

    h(2, 'Still stuck?'),
    p('Look through the ', pageLink('FAQ'), ', and ', pageLink('Health checks and monitoring'), ' for how to see what Tesria is doing. When you ask someone for help, include what you did, what you expected, what happened instead (the exact words of any message), and the version, from ', b('Administration'), ', ', b('About'), ' (or ', c('https://your-server/api/health'), ' while signed in).'),
  ))

  // =================================================================== FAQ
  await page('FAQ', null, doc(
    p('Questions people ask when they first meet Tesria. Choose a question to see its answer.'),

    h(2, 'The basics'),
    q('What is Tesria, in one sentence?',
      p('A wiki: a website where your team writes, organizes and finds its knowledge together, which you run on your own computer or server instead of renting from someone else. See ', pageLink('What is Tesria'), '.')),
    q('Is it free?',
      p('Yes. Tesria is open source under the Apache License 2.0: you may use it, change it and run it for anything, including commercially, with no fee and no limit on people or pages. See ', pageLink('License and credits'), '.')),
    q('Do I need to know how to program to use it?',
      p('No. Writing and organizing pages is all done in the browser. Installing it needs someone comfortable typing a few commands into a terminal, once; ', pageLink('Quick start'), ' has every one of them.')),
    q('Is there an app for phones?',
      p('There is nothing to install: Tesria works in the phone’s own browser, reading and writing, with menus made for touch. See ', pageLink('Tesria on phones and tablets'), '.')),

    h(2, 'Running it'),
    q('What kind of computer do I need?',
      p('A computer or server that runs Docker, with at least 2 processor cores, 2 GB of memory and 20 GB of disk. An old laptop or a small home server is enough to start. See ', pageLink('System requirements'), '.')),
    q('Do I need a domain name, or the internet?',
      p('No to both. Tesria runs happily on a home or office network with no domain and no internet connection, reached by the server’s name, such as ', c('studio.local'), '. A domain is only needed if people will open it from outside your network. See ', pageLink('Opening Tesria by name'), '.')),
    q('Why does my browser say “Not secure”?',
      p('On your own network, Tesria makes its own certificate, which each device has to be told to trust, once. It takes about three minutes: see ', pageLink('Trusting the local certificate'), '.')),
    q('How do I update Tesria?',
      p('Download the new release and run two commands, with a backup first. See ', pageLink('Upgrading'), '.')),
    q('Is my wiki backed up?',
      p('Yes, from the moment Tesria first starts, with nothing to set up: daily copies of everything, and a continuous record of changes that can bring the wiki back to any moment. Those copies are on the same machine, though, so also set up an offsite copy. See ', pageLink('Backups and recovery'), '.')),
    q('What happens if the server dies?',
      p('With an offsite copy, you install Tesria on another machine and restore from it. See ', pageLink('When the machine is gone'), '. Without one, the backups are lost with the server, which is why an offsite copy matters.')),

    h(2, 'Your data'),
    q('Where are my pages kept?',
      p('On your server, in Docker’s storage: the database, the attached files and the backups each have their own. Nothing is stored anywhere else.')),
    q('Does Tesria send anything to anyone?',
      p('Only what you set up: email through your mail server, offsite backups to the place you choose, and webhooks to the addresses you enter. When someone pastes a link that shows a preview, your server fetches that page’s title and picture. A server on a real domain also asks Let’s Encrypt for its certificate. Nothing is sent to the people who make Tesria.')),
    q('How do I get my pages out?',
      p('Any page downloads as Markdown, HTML or PDF, and a whole space as a website or a wiki pack. Scripts can read everything through the REST API. See ', pageLink('Exporting and publishing'), '.')),
    q('Can I import from Confluence or another wiki?',
      p('Not yet. Tesria imports its own wiki packs, so a space can move from one Tesria to another; and a script can create pages through the ', pageLink('REST API'), ', or an AI assistant through ', pageLink('MCP'), '.')),
    q('Can I move a space to another Tesria?',
      p('Yes: export it as a wiki pack, with its history, comments and files, and import the pack on the other one. See ', pageLink('Wiki packs'), '.')),

    h(2, 'People and sharing'),
    q('Can I keep some spaces private?',
      p('Yes. When you create a space you choose whether everyone signed in can see it or only the people in its groups, and you can limit any space to particular people or groups later, and any page further still. See ', pageLink('Who can see a space'), ' and ', pageLink('Restrictions'), '.')),
    q('Can people read without an account?',
      p('Yes, for spaces you choose to publish, such as public documentation. It takes two switches, one for the whole wiki and one for the space, so nothing is public by accident. See ', pageLink('Public reading'), '.')),
    q('Can several people edit a page at the same time?',
      p('Yes: everyone sees each other’s changes as they type. Live editing is on unless an administrator has turned it off. See ', pageLink('Editing at the same time'), '.')),
    q('Can AI assistants use it?',
      p('Yes, through MCP, with a token you make. An assistant sees and changes only what you can, can be kept to reading only, and what it writes shows up in the page’s history. See ', pageLink('MCP'), '.')),
    q('I forgot my password. What now?',
      p('Choose ', b('Forgot Your Password?'), ' on the sign-in page, or ask an administrator for a reset link. See ', pageLink('Resetting a password'), '.')),
  ))

  // ============================================================== Glossary
  await page('Glossary', null, doc(
    p('The words Tesria uses, in plain English, from A to Z. Where a word has a page of its own, the entry links to it.'),

    h(2, 'A'),
    ul(
      term('Accept All, Reject All', 'the buttons above the editor when a page has changed under you, from another person, a script or an assistant. They keep or discard those highlighted changes. See ', pageLink('Changes from assistants and the API'), '.'),
      term('Administrator', 'someone in the administrator tier, who runs the wiki day to day: accounts, settings, backups and security. What each administrator may do is set by their role.'),
      term('API token', 'a long secret, made on your profile, that lets a script or an AI assistant act as you. It can be made read-only. See ', pageLink('API tokens'), '.'),
      term('Archive', 'to put a space away without deleting it: it leaves the list of spaces and public reading, and nothing in it is touched. It can be brought back at any time.'),
      term('Attachment', 'a file stored with a page, such as a picture, a PDF or a video, up to 25 MB. See ', pageLink('Attachments'), '.'),
      term('Audit log', 'the record of every administrative change: who did what, and when. It is chained, so that editing or deleting an entry is detected.'),
    ),
    h(2, 'B'),
    ul(
      term('Backup', 'a copy of the wiki that it can be brought back from. Tesria makes them by itself, from the first start. See ', pageLink('Backups and recovery'), '.'),
    ),
    h(2, 'C'),
    ul(
      term('Certificate', 'what lets a browser confirm it is talking to your server. On your own network, each device has to be told once to trust Tesria’s. See ', pageLink('Trusting the local certificate'), '.'),
      term('Comment', 'a note on a page, or on a few words of it, for discussion that should not be in the page itself. A thread can be resolved when it is settled. See ', pageLink('Comments'), '.'),
    ),
    h(2, 'D'),
    ul(
      term('Draft', 'a page, or changes to a page, not yet published. A new page is a draft only its writer can see until ', b('Publish'), '. See ', pageLink('Drafts, Publish and Update'), '.'),
    ),
    h(2, 'E'),
    ul(
      term('Element', 'anything you can put on a page besides plain text: a table, a panel, a picture, a chart, a diagram. See ', pageLink('Elements'), '.'),
      term('Excerpt', 'a part of a page marked so that other pages can include it, and show it up to date wherever it appears.'),
      term('Export', 'a download of a page (Markdown, HTML or PDF) or of a whole space (a website or a wiki pack). See ', pageLink('Exporting and publishing'), '.'),
    ),
    h(2, 'G'),
    ul(
      term('Group', 'a named set of people, so that a space or page can be shared with all of them at once. Five are built in: ', b('Users'), ' (everyone with an account), ', b('Admins'), ' and ', b('Owner'), ' keep themselves up to date, and ', b('Global Viewers'), ' and ', b('Global Reviewers'), ' can read every space. Each space also has four of its own: its Admins, Editors, Viewers and Reviewers. See ', pageLink('Groups'), ' and ', pageLink('Who can see a space'), '.'),
    ),
    h(2, 'H'),
    ul(
      term('History', 'every version a page has had, with who made it and when. Any version can be looked at or brought back. See ', pageLink('History and restoring'), '.'),
      term('Home page', 'the page a space opens on: its front door, usually saying what the space is for.'),
    ),
    h(2, 'I'),
    ul(
      term('Instance', 'one installation of Tesria, with its own accounts, spaces and settings. “This instance” means your Tesria.'),
      term('Instance-wide template', 'a template offered in every space, rather than one. See ', pageLink('Templates'), '.'),
    ),
    h(2, 'K'),
    ul(
      term('Key', 'a space’s short code, such as ENG or TEAM, used in the address of every page in it. It cannot be changed after the space is made.'),
      term('Kill switches', 'three switches in ', ...adminAt('Security'), ' that take effect at once for the whole wiki: public spaces, public registration, and two-factor for administrators.'),
    ),
    h(2, 'L'),
    ul(
      term('Label', 'a one-word tag on a page, such as ', i('onboarding'), ', for finding related pages across spaces. See ', pageLink('Labels'), '.'),
      term('Live content', 'a block that works out what to show each time the page is read, such as the pages under this one, or the pages with a label. Tesria has twelve kinds. See ', pageLink('Live content'), '.'),
    ),
    h(2, 'M'),
    ul(
      term('MCP', 'the Model Context Protocol: a common way for AI assistants to use other software. Tesria has an MCP server built in. See ', pageLink('MCP'), '.'),
      term('Mention', 'a person’s name typed after ', c('@'), ' in a page or comment. They are told about it. See ', pageLink('Mentions and notifications'), '.'),
    ),
    h(2, 'N'),
    ul(
      term('Notification', 'a message in the bell at the top of the page, and by email if you ask for it, when something you watch changes or someone mentions you.'),
    ),
    h(2, 'O'),
    ul(
      term('Offsite copy', 'a copy of the backups kept somewhere other than the server: a cloud bucket, a network drive or a removable drive, so that losing the machine does not lose the wiki. See ', pageLink('Offsite copies'), '.'),
      term('Open space', 'a space that has not been limited to particular people, which everyone signed in can read, edit and manage. Whoever creates a space chooses whether it starts open.'),
      term('Owner', 'the one account that owns the wiki. It can do everything, and nobody else can suspend it, reset it or take its place. Ownership can be handed over.'),
    ),
    h(2, 'P'),
    ul(
      term('Page', 'one document in a space. Pages sit in a tree: any page can have pages under it.'),
      term('Page properties', 'a small table of facts at the top of a page, such as its owner and status, which a report on another page can gather from many pages at once.'),
      term('Page tree', 'the outline of a space’s pages in its sidebar, showing which page sits under which. See ', pageLink('The page tree and reordering'), '.'),
      term('Panel', 'a colored box that makes a paragraph stand out: Info, Note, Tip, Warning or Error. See ', pageLink('Panels'), '.'),
      term('Point-in-time recovery', 'bringing the wiki back to any moment you choose, to the second, not only to when a backup was taken.'),
      term('Public address', 'the address people use to open your Tesria, set in ', ...adminAt('Settings'), '. Links in emails use it.'),
      term('Public reading', 'letting people without an account read chosen spaces. It needs two switches: one for the wiki and one for the space. See ', pageLink('Public reading'), '.'),
      term('Publish', 'to make a draft a real page that others can see. Later changes are published with ', b('Update'), '.'),
    ),
    h(2, 'R'),
    ul(
      term('Read-only token', 'an API token that can read and search but not change anything. The right choice for most scripts and assistants.'),
      term('Recovery code', 'one of a set of single-use codes you save when you turn on two-factor sign-in. One gets you in if you lose your phone, or resets your password. See ', pageLink('Two-factor and recovery codes'), '.'),
      term('Restore', 'to bring something back: a page from the trash, an older version of a page, or the whole wiki from a backup. See ', pageLink('Restoring and undo'), '.'),
      term('Restore drill', 'a test that restores a backup somewhere temporary and checks it, without touching the wiki. A backup that has never been restored has not been proved to work. See ', pageLink('Restore drills'), '.'),
      term('Restriction', 'a limit on who may view or edit one page, and the pages under it, narrower than its space. See ', pageLink('Restrictions'), '.'),
      term('Retention', 'how long backups are kept before the oldest are removed. See ', pageLink('Retention'), '.'),
      term('Right', 'permission to do one kind of thing across the wiki, such as ', i('Create spaces'), ' or ', i('Use API tokens'), '. Roles hold rights.'),
      term('Role', 'a named set of rights, such as the built-in User and Administrator roles. Everyone has one. See ', pageLink('Roles'), '.'),
    ),
    h(2, 'S'),
    ul(
      term('Session', 'one device where you are signed in. Your profile lists them, and any one can be signed out. See ', pageLink('Sessions'), '.'),
      term('Slash menu', 'the list of elements that appears when you type ', c('/'), ' in the editor. See ', pageLink('The slash menu'), '.'),
      term('Space', 'a home for pages that belong together, such as a team’s or a project’s, with its own page tree and its own list of who can read and edit it. See ', pageLink('What a space is'), '.'),
      term('Space permissions', 'who may View, Edit or Admin a space: people, groups, or everyone signed in. See ', pageLink('Who can see a space'), '.'),
      term('Status', 'a small colored label inside a sentence or table, such as ', i('IN PROGRESS'), ' or ', i('DONE'), '.'),
    ),
    h(2, 'T'),
    ul(
      term('Template', 'a page that new pages start from, with headings and hints already in place. See ', pageLink('Templates'), '.'),
      term('Tier', 'one of three levels, User, Administrator and Owner, that decides who may act on whom. A role is a set of rights within a tier. See ', pageLink('Owner, administrators and users'), '.'),
      term('Tracked changes', 'changes made to a page while you were editing it, by someone else, a script or an assistant, shown highlighted for you to accept or reject.'),
      term('Trash', 'where deleted pages go. They can be restored from there, or deleted permanently. See ', pageLink('Trash'), '.'),
      term('Two-factor sign-in', 'signing in with a six-digit code from an app on your phone as well as your password, so that a stolen password alone is not enough.'),
    ),
    h(2, 'U'),
    ul(
      term('Update', 'the button that publishes your changes to a page that already exists. Each update makes a new version.'),
    ),
    h(2, 'V'),
    ul(
      term('Version', 'one saved state of a page. Every publish and update adds one to its history.'),
    ),
    h(2, 'W'),
    ul(
      term('Watch', 'asking to be told when a page or a whole space changes. See ', pageLink('Watching'), '.'),
      term('Webhook', 'Tesria calling another program the moment something happens in a space. See ', pageLink('Webhooks'), '.'),
      term('Wiki pack', 'one file holding a whole space, with its history, comments and attachments, for keeping or for moving to another Tesria. See ', pageLink('Wiki packs'), '.'),
    ),
  ))

  // ========================================================== Release notes
  const notes = top['Release notes']
  await page('Release notes', null, doc(
    p('What each version of Tesria brought. Read these before you upgrade, to know what will be different afterwards; ', pageLink('Upgrading'), ' explains the upgrade itself.'),
    p('To see which version you are running, open ', b('Administration'), ', then ', b('Dashboard'), ': the ', b('Tesria Version'), ' card shows it, with the version you upgraded from, and so does ', b('About'), '. Signed in, ', c('https://your-server/api/health'), ' (', c('your-server'), ' being your Tesria’s address) includes it too, as ', c('"version"'), '; to anyone not signed in it says only that Tesria is running, so the version is not advertised.'),
    p('Versions are numbered like ', c('0.5.0'), ': the last number changes for fixes, the middle one for new features. Every page on this site ends with a table saying which version it applies to.'),
    live('children', { depth: '1', sort: 'position' }),
  ))
  await page('Tesria 0.8', notes, doc(
    p('Tesria 0.8, released September 27, 2026, installs with one command: Tesria makes its own passwords and keys, and asks you to save the one that unlocks your backups. 0.8.1 adds a second look, Glass, beside the one Tesria has always had, now called Minimal.'),
    toc(),

    h(2, 'Before you upgrade'),
    p('Upgrading from 0.7 needs nothing new: the usual steps in ', pageLink('Upgrading'), ' are all there is.'),
    ul(
      li(p(b('Your settings file keeps working.'), ' If you have a ', c('.env'), ', every value in it is used and kept. Tesria only makes up a password or key that is missing, and never one for a database or backups that already exist.')),
      li(p(b('Still using the example passwords?'), ' If your ', c('.env'), ' still has the ', c('change-me'), ' values from the example file, Tesria starts, but warns at every start and raises a security alert, because those passwords are public. ', pageLink('Security hardening'), ' explains changing each one.')),
      li(p(b('An iPhone that showed a black page'), ' when opening Tesria may need one more step after the upgrade: in the Settings app, ', b('Apps'), ', ', b('Safari'), ', ', b('Advanced'), ', ', b('Website Data'), ', remove your Tesria’s address. See below for why.')),
    ),

    h(2, 'What is new in 0.8'),
    ul(
      li(p(b('No settings to write.'), ' A new install is ', c('docker compose up -d'), ' in the unzipped folder. Tesria makes each of its passwords and keys the first time it starts, keeps each one only where it is needed, and never shows them to the parts of Tesria that do not need them. See ', pageLink('Quick start'), '.')),
      li(p(b('Save the backup key.'), ' Your continuous backup is encrypted with a key Tesria made for you, and it cannot be restored without it. Tesria writes it to ', c('backup-key.txt'), ' in the Tesria folder, asks during setup where you have kept it, and shows a reminder on the Backups page until someone says it is saved. See ', pageLink('Backups and recovery'), '.')),
      li(p(b('Live editing and PDF export are on from the start,'), ' since the keys they need are made for you.')),
      li(p(b('Trusting a device is simpler.'), ' The ', c('/trust'), ' page gives each computer one command, which shows the certificate’s fingerprint and trusts it. Checking the fingerprint against the server’s first is optional, as it is when you first connect to a server with SSH: on a network you run yourself, it is fine to skip. See ', pageLink('Trusting the local certificate'), '.')),
      li(p(b('No more black page on iPhones.'), ' Tesria no longer offers a newer kind of connection that Safari on an iPhone would take up and then hang on.')),
      li(p(b('Donut charts.'), ' The chart element has a Donut type beside Pie, with the total in the middle, and the Backups page shows each disk as one. See ', pageLink('Chart'), '.')),
      li(p(b('Settings one card to a row'), ' in Administration, like every other administration page.')),
      li(p(b('Complete license notices'), ' for everything Tesria is built from, in the About tab and inside every image.')),
    ),

    h(2, '0.8.4'),
    p('Released September 30, 2026, the same day as 0.8.3. Download the new ', c('tesria-deploy.zip'), ' and unzip it over your Tesria folder as usual; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('Undo works after restoring to a moment.'), ' Undoing a restore to a chosen moment failed every time; it now puts the wiki back exactly as it was when the restore began. See ', pageLink('Backups and recovery'), '.')),
      li(p(b('A security update'), ' for the library that cleans diagram labels, which the vulnerability check in ', b('About'), ' flagged. Tesria was not exposed, but the check is clean again.')),
      li(p(b('Every library brought up to date,'), ' including .NET, React, Mermaid, KaTeX and the live-editing server.')),
    ),

    h(2, '0.8.5'),
    p('Released September 30, 2026, the same day as 0.8.4. Download the new ', c('tesria-deploy.zip'), ' and unzip it over your Tesria folder as usual; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('Closing a page lets outside changes straight in.'), ' For two minutes after someone closed the editor, an AI assistant\'s or the API\'s change to that page showed as changes to review, and rejecting them undid it. Closing the editor, going to another page or closing the tab now ends that at once.')),
      li(p(b('Safer API and AI assistant saves.'), ' A page with elements in impossible places is refused with the reason, a section save takes exactly one section, and a live block stays live through a Markdown save.')),
      li(p(b('Charts count numbers with units,'), ' such as "30 minutes" or "5 people".')),
      li(p(b('In Safari, the slash menu follows only a moving pointer,'), ' so ', c('/table'), ' then Enter inserts a table.')),
      li(p(b('Colored text on a highlight is readable in the dark theme.'))),
      li(p(b('One slow webhook receiver no longer holds up the others.'))),
      li(p(b('Install and backup fixes:'), ' Change Email is rate limited, the setup wizard keeps a saved public address, an example secret stays flagged until it is replaced, and a hand-run restore says how to undo it.')),
    ),

    h(2, '0.8.6'),
    p('Released October 1, 2026. Download the new ', c('tesria-deploy.zip'), ' and unzip it over your Tesria folder as usual; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('Space exports keep going when you leave the page.'), ' Prepare the Site and Prepare the Pack run on the server; ', b('Downloads'), ' in your notifications shows their progress, Cancel and Download, and the bell says when one is ready. See ', pageLink('A space as a website'), '.')),
      li(p(b('A new page survives a crash.'), ' It is kept on your device until you publish it, and offered back with ', b('Restore It'), '.')),
      li(p(b('The setup wizard picks up where you left off,'), ' with the answers you gave, and shows new recovery codes rather than confirming ones you never saw.')),
      li(p(b('Export as PDF says Preparing PDF…'), ' until the file arrives, and colored text on a highlight is readable in every theme.')),
      li(p(b('Safer upgrades and settings:'), ' an older Tesria no longer starts on a database a newer one has updated, live editing survives a database restart, and Require Two-Factor for Administrators waits until you have two-factor yourself.')),
      li(p(b('Passwords:'), ' a common password with numbers, symbols or look-alike letters added, such as ', i('Password123!'), ', is refused.')),
    ),

    h(2, '0.8.7'),
    p('Released October 1, 2026, the same day as 0.8.6. Download the new ', c('tesria-deploy.zip'), ' and unzip it over your Tesria folder as usual; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('An exported site’s page filter can be cleared'), ' with the same button as in the app. It was missing, and the browser’s own was hidden.')),
      li(p(b('The page tree’s drag and drop'), ' uses the newest version of its library, checked on phones and desktops.')),
    ),
    h(2, '0.8.10'),
    p('Released December 25, 2026. A security update: 0.8.9 on a newer .NET, with its libraries brought up to date, and nothing else changed. Update soon, above all if people can reach your Tesria from the internet. Download the new ', c('tesria-deploy.zip'), ' and unzip it over your Tesria folder as usual; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('.NET'), ' is updated to fix a security flaw: a crafted request could keep the server busy, without signing in.')),
      li(p(b('Email and diagrams'), ' use newer versions of their libraries, with security fixes of their own.')),
    ),
    h(2, '0.8.9'),
    p('Released November 27, 2026. A library update: 0.8.8 with its libraries brought up to date, and nothing else changed. Download the new ', c('tesria-deploy.zip'), ' and unzip it over your Tesria folder as usual; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('Email'), ' uses the newest version of its library, which no longer brings in encryption code Tesria never used.')),
      li(p(b('The API reference'), ' at ', c('/api/docs'), ' uses the newest version of its reader.')),
    ),
    h(2, '0.8.8'),
    p('Released November 7, 2026. A security update: 0.8.7 with its libraries brought up to date, and nothing else changed. Download the new ', c('tesria-deploy.zip'), ' and unzip it over your Tesria folder as usual; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('DOMPurify 3.4.17,'), ' which cleans what Mermaid draws, closes three advisories, one of them rated critical.')),
      li(p(b('A library email uses'), ' moves past two denial-of-service advisories, and Mermaid now uses Tesria’s own KaTeX, past another advisory.')),
    ),
    h(2, '0.8.3'),
    p('Released September 30, 2026. New chart options and code block colors, and the rest of the fixes from the full test of 0.8.1. Download the new ', c('tesria-deploy.zip'), ' and unzip it over your Tesria folder as usual; see ', pageLink('Upgrading'), ', which now says to upgrade in that folder rather than a new one.'),
    ul(
      li(p(b('Charts.'), ' Axes and gridlines, axis titles, value labels, stacked columns and bars, points, smooth curves and filled areas for lines, a Y axis fitted to the data, a legend beside or hidden, three sizes, number formats, a color of your own for each series, and more for pies and donuts. Donuts draw clean edges. See ', pageLink('Chart'), '.')),
      li(p(b('Code blocks.'), ' XML, and a ', b('Colors'), ' menu with GitHub, Dracula, Monokai, Nord and Solarized schemes; your next block starts in the colors you chose last. See ', pageLink('Code block'), '.')),
      li(p(b('Accounts.'), ' A changed sign-in email waits for a link sent to the new address; single sign-on asks for Tesria’s two-factor code when it is on; new passwords cannot be one of the most common; email that could not be sent during a mail outage is tried again.')),
      li(p(b('Administration.'), ' The Audit tab filters by action, person and date and reads back to the first entry; security alerts name the account; the Owner role always holds every right; saving the Roles grid no longer undoes someone else’s change.')),
      li(p(b('Everyday fixes.'), ' Dragging a chart or an embed moves it whole; the slash menu scrolls to its highlight; words typed after a link stay plain; lists pasted from Word stay lists; readers no longer see editing controls they cannot use; the page tree follows other people’s changes; the phone menu keeps its results in view while you type.')),
      li(p(b('Backups and exports.'), ' Offsite retention prunes old copies as it should; Test Restore fails an empty backup; HTML exports keep done tasks ticked and carry their videos; an exported site’s Not Found page works at any address.')),
      li(p(b('Installing.'), ' A new instance is invite-only until the owner chooses; a trial copy can no longer take over an install from before 0.8.2; a second Tesria’s own ports reach the trust page, the redirect and email links; Windows paths in ', c('.env'), ' that quotes would mangle are refused with a clear message.')),
      li(p(b('For scripts and assistants.'), ' Bad API tokens get 401, documents the editor cannot show are refused, and an assistant saving one section of a page replaces only that section. See ', pageLink('What an assistant can do'), '.')),
    ),
    h(2, '0.8.2'),
    p('Released September 30, 2026. The fixes from a full test of 0.8.1 before the public launch: every serious problem the testers found, and five security issues. Download the new ', c('tesria-deploy.zip'), ' and unzip it over your folder as usual; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('Backups.'), ' The cloud copy of the database gets its backups; restoring to a chosen moment works from the admin page and brings attachments back; the runbook’s point-in-time steps work as written; a missing network drive or a wrong cloud setting no longer stops backups, and each card says what is wrong. See ', pageLink('Backups and recovery'), '.')),
      li(p(b('Staying up.'), ' A slow webhook receiver no longer restarts Tesria, Tesria restarts itself if it starts before its database, and a changed ', c('APP_DB_PASSWORD'), ' takes effect by itself.')),
      li(p(b('Unpublished work.'), ' ', b('Close'), ' asks before leaving unpublished changes (', b('Keep as Draft'), ' or ', b('Discard'), '), a shared draft says whose changes it holds, and an assistant’s change no longer overwrites what you are typing. See ', pageLink('Drafts, Publish and Update'), '.')),
      li(p(b('The editor.'), ' Enter in a popup no longer publishes the page, a status keeps its label as you type, and a gallery holds as many pictures as you add.')),
      li(p(b('A second Tesria on one computer'), ' can no longer take over the first: each install remembers its folder. See ', pageLink('Installing with Docker Compose'), '.')),
      li(p(b('Content.'), ' Imported wiki packs keep their page order (import an earlier import again to fix it), and Markdown keeps statuses, dates and mentions in tables.')),
      li(p(b('Security.'), ' Webhooks and emails say nothing about pages the recipient cannot see, issuing a password reset link asks for your password again, deleting a page checks every page under it, and the allowlists and the sign-in page accept only what they should.')),
    ),
    h(2, '0.8.1'),
    p('Released September 28, 2026. A new look to choose, and a tidier top bar in both looks. Nothing to do when you upgrade: everyone starts in Minimal, which is Tesria as it has always looked.'),
    ul(
      li(p(b('Minimal or Glass.'), ' The appearance menu (the sun, moon or screen button at the top right) has a ', b('Style'), ': ', b('Minimal'), ', the look Tesria has always had, or ', b('Glass'), ', the frosted look of tesria.com, with a floating sidebar, glass buttons and frosted menus. Each person chooses for themselves, and the choice is kept in the browser, like light and dark. See ', pageLink('Theme and accent'), '.')),
      li(p(b('Reduce Motion.'), ' Glass animates a little: the sidebar folds into a button when you hide it, and menus open out of their buttons. The ', b('Reduce Motion'), ' switch under Style turns that off, and your device’s own setting is followed too.')),
      li(p(b('A look for each element.'), ' A status, a chart, a code block and a diagram each have a ', b('Style'), ': ', b('Theme Default'), ' follows each reader’s choice, and ', b('Minimal'), ' or ', b('Glass'), ' keeps it that way for everyone, in exports too. See ', pageLink('Status'), ', ', pageLink('Chart'), ', ', pageLink('Code block'), ' and ', pageLink('Diagram (Mermaid)'), '.')),
      li(p(b('The top bar makes room.'), ' When its contents do not fit, it folds into the ', b('☰'), ' menu at its left instead of a More menu, and on a narrow screen the theme button and the bell move into that menu too. ', b('Sign Out'), ' has moved to the top right of your profile page. See ', pageLink('Finding your way around'), '.')),
      li(p(b('The breadcrumb stays in view.'), ' It is larger, and on a computer it stays at the top as you scroll, across from a page’s buttons, when it fits there; otherwise it is the first line of the page. A page deep in the tree shows the space, ', b('…'), ', its parent and itself, only when the whole trail does not fit, and ', b('…'), ' opens the levels in between. See ', pageLink('Finding your way around'), '.')),
      li(p(b('Exported sites in Glass'), ' have the frosted top bar from the start, and a site’s folders are kept short enough for Windows, which would not unzip or open a page deep in a tree of long titles.')),
      li(p(b('Tabs never scroll sideways.'), ' Tabs that do not fit, in Administration, Space Settings and under a page, go into a ', b('•••'), ' menu at the end of the row.')),
      li(p(b('Names in Title Case.'), ' Buttons, tabs, headings and labels are capitalized the same way everywhere: ', b('Watch This Space'), ', ', b('+ New Page'), ', ', b('Space Settings'), '.')),
      li(p(b('On a phone,'), ' a space’s buttons float at the top right, with ', b('Watch This Space'), ' in its ', b('⋮'), ' menu; the page list in the ☰ menu scrolls on its own, fills the screen, and keeps its place when the keyboard closes; and the ', b('Filter pages'), ' box has a button to clear it.')),
      li(p(b('Diagrams follow light and dark'), ' when you switch while a page is open, instead of keeping the colors they were drawn in.')),
      li(p(b('Fixed:'), ' a horizontal bar chart’s bars had shrunk to thin lines; the page could scroll sideways on some phones.')),
    ),
  ))
  await page('Tesria 0.7', notes, doc(
    p('Tesria 0.7, released September 24, 2026, is the first release you install without building anything: it comes as ready-made images, and a small download with the few files needed to run them.'),
    toc(),

    h(2, 'Before you upgrade'),
    p('These only matter if you already run Tesria 0.6. See ', pageLink('Upgrading'), ' for the steps themselves.'),
    ul(
      li(p(b('Installed with git clone?'), ' That keeps working exactly as before: ', c('git pull'), ', then ', c('docker compose up -d --build'), '. The containers are recreated once, because Tesria’s images now have names. Your wiki is not touched.')),
      li(p(b('Want the ready-made images instead?'), ' Unzip ', c('tesria-deploy.zip'), ' into a new folder, copy your ', c('.env'), ' into it, and run ', c('docker compose pull'), ' and ', c('docker compose up -d'), ' there. Your wiki carries over: Docker keeps it under the project’s name, not the folder’s. If you set up ', pageLink('Real visitor addresses with Docker Desktop', 'real visitor addresses'), ', run that setup again from the new folder.')),
    ),

    h(2, 'What is new'),
    ul(
      li(p(b('Ready-made images.'), ' Every release is published on Docker Hub and on GitHub’s registry, for Intel, AMD and ARM computers, so installing and upgrading is a download instead of a build, and needs half the memory. See ', pageLink('Quick start'), '.')),
      li(p(b('tesria-deploy.zip.'), ' About 100 KB with everything needed to run those images: no source code, and no Git. Upgrading is unzipping the next one over it.')),
      li(p(b('A space’s home page lists its contents,'), ' each section and the pages in it, numbered like the sidebar. An exported website’s front page shows the same.')),
    ),

    h(2, '0.7.1'),
    p('Released the same day. On an exported website, choosing a page in the sidebar no longer scrolls the sidebar back to the top, so you keep your place in a long list of pages.'),
    h(2, '0.7.2'),
    p('Released September 25, 2026. On a phone, an exported website opens each page first, with its list of pages behind a menu button in the top bar, instead of above the page. The button turns into a cross to close the list, and takes you back to where you were reading.'),
    h(2, '0.7.5'),
    p('Released the same day. The sign-in page and the setup wizard show the TESRIA wordmark too, as the header does.'),
    h(2, '0.7.4'),
    p('Released September 26, 2026. A new look for Tesria’s own mark and name; nothing else changes. Upgrade as usual; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('A new mark:'), ' four layers, one for each thing Tesria does (write, keep, share and automate), each in its own color, in the header, on exported websites and as the browser tab’s icon. It no longer takes on your accent color.')),
      li(p(b('The name is now the TESRIA wordmark,'), ' as on tesria.com. A Tesria with its own name and logo still shows its own.')),
      li(p(b('Teal is no longer one of the accent colors.'), ' If you had chosen it, Tesria now uses blue; choose another from the appearance menu. Teal text and highlights in your pages are unchanged.')),
    ),
    h(2, '0.7.3'),
    p('Released September 25, 2026. Fixes from an outside review of Tesria’s code. Upgrade as usual; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('Restoring a backup works again.'), ' Since 0.6, a restore from the backups page left Tesria unable to read the restored wiki. If you restored since then and Tesria has not worked properly since, upgrade and restore again. A restore now also stops before changing anything if the attachments in the backup cannot be unpacked, instead of finishing with the pages but not their files.')),
      li(p(b('Live editing ends when access does.'), ' Someone whose access to a page was taken away could keep editing it live for up to ten minutes. Tesria now checks every live editing connection when it opens and once a minute after, and ends it as soon as the person may no longer edit the page.')),
      li(p(b('Canceling a restore that has not started yet works.'), ' It used to fail with an error, and the restore could run later anyway.')),
      li(p(b('One more container keeps running.'), ' ', c('docker compose ps'), ' now shows ', c('migrate'), ' as ', c('Up'), ' instead of finished. That is expected: it brings a restored backup up to date, and checks the database every thirty seconds.')),
    ),
  ))
  await page('Tesria 0.6', notes, doc(
    p('Tesria 0.6, released September 24, 2026, is the first public release: Tesria’s source code and these docs are open to everyone. If you already run 0.5, read ', i('Before you upgrade'), ' first: two things need doing once.'),
    toc(),

    h(2, 'Before you upgrade'),
    p('These only matter if you already run Tesria 0.5. The upgrade itself is the usual one; see ', pageLink('Upgrading'), '.'),
    ul(
      li(p(b('APP_DB_PASSWORD is now required.'), ' Tesria will not start without it in ', c('.env'), '. Anyone who followed the setup already has it. See ', pageLink('Configuration reference'), '.')),
      li(p(b('Recreate the stack once.'), ' Tesria’s services now talk over a fixed private network, which needs them recreated after the update: run ', c('docker compose down'), ', then ', c('docker compose up -d --build'), '. Never add ', c('-v'), ' to ', c('down'), ': that deletes the wiki and its backups.')),
      li(p(b('Keep your database names.'), ' The example settings now suggest ', c('tesria'), ' for the database, for new installs. An existing install keeps whatever its ', c('.env'), ' says.')),
    ),

    h(2, 'What is new'),
    ul(
      li(p(b('Safer by default.'), ' Tesria no longer holds the database owner’s password while it runs; someone whose access is taken away is disconnected from live editing at once; each new account is recorded in the audit log; and an administrator can limit which websites pictures may come from. See ', pageLink('Security hardening'), '.')),
      li(p(b('Real visitor addresses.'), ' Sign-in limits, security alerts and the audit log now see each device’s own address when people come in through Tailscale, and under Docker Desktop after one setup command. See ', pageLink('Real visitor addresses with Docker Desktop'), '.')),
      li(p(b('Clearer security alerts.'), ' An alert about many refused requests now says which pages were refused, whether the visitor was signed in, and which browser it was.')),
      li(p(b('Two new administration tabs.'), ' ', b('About'), ' lists everything Tesria is built from, with licenses, and checks it for known vulnerabilities when you ask. ', b('API Tokens'), ' shows every token, how much it is used, and what AI assistants did with it.')),
      li(p(b('Export progress.'), ' Exporting a space shows how far along it is.')),
      li(p(b('These docs,'), ' now public at tesria.com/docs, with a section for developers.')),
      li(p(b('Single sign-on is in beta.'), ' It works with any OpenID Connect provider, and reports on how it went with yours are welcome. See ', pageLink('Single sign-on (OIDC)'), '.')),
    ),
  ))
  await page('Tesria 0.5', notes, doc(
    p('Tesria 0.5, released September 24, 2026, is the first numbered release. It includes everything below. If you ran a build from before it, read ', i('Before you upgrade'), ' first: a few things now work differently.'),
    toc(),

    h(2, 'Before you upgrade'),
    p('These only matter if you already run Tesria from a build made before 0.5.'),
    ul(
      li(p(b('API tokens now expire.'), ' A token made before 0.5 expires 90 days after the upgrade. A week before, its owner is told in the app and by email, and can make a new one. See ', pageLink('API tokens'), '.')),
      li(p(b('A token can no longer manage its account.'), ' Scripts using a token cannot make or revoke tokens, or change a password, sessions or two-factor settings. Do those in the browser.')),
      li(p(b('Administrators may need two-factor sign-in.'), ' If your Tesria requires it for administrators, an administrator who has not turned it on has no administration rights until they do. Everything else keeps working for them.')),
      li(p(b('Two new rights.'), ' Resetting another administrator’s password or two-factor is for the Owner only, unless the Owner gives the right to administrators. Saving a template for the whole wiki needs its own right, which administrators have. See ', pageLink('Roles'), '.')),
      li(p(b('Other people’s email addresses'), ' are shown only to people who may view users, and to each person for their own account.')),
    ),

    h(2, 'New in 0.5'),
    h(3, 'Email'),
    ul(
      li(p(b('Send email by signing in'), ' to Gmail or Outlook, instead of typing a mail server’s password, with guides for iCloud, Zoho, Fastmail and Proton as well. See ', pageLink('Email (SMTP)', 'Email'), '.')),
      li(p(b('Invite people by email,'), ' with a message you can edit before it is sent.')),
    ),
    h(3, 'Reaching Tesria'),
    ul(
      li(p(b('From anywhere, with Tailscale.'), ' An optional part joins your tailnet and gives Tesria a private address with a real certificate, reachable only from your own devices. See ', pageLink('Reaching Tesria from anywhere with Tailscale'), '.')),
      li(p(b('Trust This Device:'), ' a page that walks any computer or phone through trusting a server on your own network, so the browser stops warning.')),
    ),
    h(3, 'Security'),
    ul(
      li(p(b('API tokens expire,'), ' after 30 days, 90 (the default), a year, or never, chosen when you make one.')),
      li(p(b('Tighter limits on what a token can reach:'), ' a token for showing one page can reach only that page.')),
      li(p(b('Drafts and the trash stay private'), ' everywhere: comments, history, attachments and labels of a draft are seen only by the people who may see the draft.')),
      li(p(b('A space you cannot see answers “not found”'), ' everywhere, not just on its pages.')),
      li(p(b('Security alerts and admin notifications'), ' are explained, with what to do about each. See ', pageLink('Security (administration)', 'Security'), '.')),
    ),
    h(3, 'Backups'),
    ul(
      li(p(b('How far back each copy can take you,'), ' and diagrams of how backups and offsite copies work. See ', pageLink('How backups work'), '.')),
    ),
    h(3, 'Versions'),
    ul(
      li(p(b('One version number,'), ' shown on the dashboard, in the API and on exported sites. Upgrading records where you came from in the audit log.')),
      li(p(b('Wiki packs keep working.'), ' A pack made by 0.5 or later imports into every later version, and the import says which version made it. See ', pageLink('Wiki packs'), '.')),
    ),
    h(3, 'The page tree and pages'),
    ul(
      li(p(b('Numbered or bulleted trees,'), ' and a filter to find a page in a long tree.')),
      li(p(b('An emoji before a page’s title.'))),
    ),
    h(3, 'Fixes'),
    ul(
      li(p('A PDF in a file block downloaded when its page was opened. It now shows in the page.')),
      li(p('The list of your sessions grew without end. It shows the five most recently ended.')),
      li(p('The setup wizard said a brand new Tesria had been upgraded.')),
      li(p('An invite used while registration was open still said “Unused”.')),
      li(p('New accounts could skip saving their recovery codes.')),
    ),

    h(2, 'Everything in 0.5'),
    h(3, 'Writing'),
    ul(
      li(p('A block editor with a slash menu and a wide range of elements: panels, layouts, tables, code, diagrams, math, charts, galleries, video, animations, embeds and more. See ', pageLink('Elements'), '.')),
      li(p('Twelve kinds of live content, from the pages under this one to a report of open tasks. See ', pageLink('Live content'), '.')),
      li(p('Templates for pages that should start alike. See ', pageLink('Templates'), '.')),
    ),
    h(3, 'Working together'),
    ul(
      li(p('Several people editing a page at once, with changes from scripts and assistants shown as tracked changes to accept or reject.')),
      li(p('Comments on a page or on a few words of it, mentions, watching, and notifications in the app and by email.')),
      li(p('A page’s full history, with any version brought back in one click.')),
    ),
    h(3, 'Organizing and sharing'),
    ul(
      li(p('Spaces with permissions for people and groups, restrictions on single pages, labels, and a trash.')),
      li(p('Full-text search across everything you can see.')),
      li(p('Exports as Markdown, HTML and PDF, a whole space as a website or a wiki pack, and public reading for the spaces you choose.')),
      li(p('A REST API with read-only and full tokens, webhooks, and a built-in MCP server for AI assistants.')),
    ),
    h(3, 'Running it'),
    ul(
      li(p('One Docker Compose file, with HTTPS set up by itself.')),
      li(p('A setup wizard, a guided tour, and tips for new people.')),
      li(p('Backups from the first start, with point-in-time recovery, restore and undo from the browser, offsite copies to the cloud, a network drive or a removable drive, and restore drills that prove they work.')),
      li(p('Roles with rights you can change, security alerts, rate limits and lockouts, two-factor sign-in, single sign-on, and an audit log that shows if it has been tampered with.')),
      li(p('Your own name, logo, favicon and colors.')),
      li(p('Every screen made for phones and tablets as well as computers.')),
    ),
  ))

  // =============================================================== Security
  await page('Security', null, doc(
    p('A wiki holds a lot of what a team knows: plans, decisions, how things are done, sometimes things that must stay private. This page explains how Tesria protects it, what it relies on you to do, and how to tell us if you find a weakness.'),
    p('It is written for anyone who wants to know. If you run a Tesria that people will reach from the internet, also work through ', pageLink('Security hardening'), ' before you open it up.'),

    h(2, 'Who can see what'),
    ul(
      li(p(b('Every request is checked.'), ' Whether it comes from the browser, a script or an assistant, Tesria checks the space’s permissions and the page’s restrictions before it answers.')),
      li(p(b('What you may not see does not exist.'), ' A page you are not allowed to see answers “not found”, the same as one that was never written, so nobody can find out it is there by guessing.')),
      li(p(b('Nothing leaks around the side.'), ' Search, notifications, live content, exports and the admin dashboard only ever show what the person looking may see.')),
      li(p(b('Nothing is public by accident.'), ' Reading without an account needs two switches, one for the whole wiki and one for the space, and publishing a space alerts every administrator.')),
    ),

    h(2, 'Signing in'),
    ul(
      li(p(b('Passwords are never stored,'), ' only a fingerprint made with Argon2id, a method designed to make guessing slow and expensive even for someone who steals the database.')),
      li(p(b('Guessing is slowed down.'), ' After 5 wrong passwords, an account is locked for a minute, doubling up to 15 minutes; and each address may only try 10 times a minute. Both are adjustable, and never permanent, so nobody can lock someone else out for good.')),
      li(p(b('Two-factor sign-in,'), ' with a code from a phone app and single-use recovery codes, for anyone who wants it. Administrators can be required to use it.')),
      li(p(b('Single sign-on'), ' with your organization’s own sign-in service, if you set it up.')),
    ),

    h(2, 'Staying signed in safely'),
    ul(
      li(p(b('Sessions end.'), ' After 14 days without use, and after 90 days however much it is used, a session signs out.')),
      li(p(b('You can see and end each one.'), ' Your profile lists every device where you are signed in; sign out any of them. Changing your password signs out all the others.')),
      li(p(b('An unattended browser cannot do the worst things.'), ' Administration that is hard to undo, such as changing roles, asks for your password again unless you signed in within the last 5 minutes. Deleting a space or restoring a backup asks for it every time.')),
    ),

    h(2, 'Your data on the server'),
    ul(
      li(p(b('Encrypted on the way.'), ' Everything you do in Tesria goes over HTTPS, and the sign-in cookie is marked so that a browser never sends it without HTTPS.')),
      li(p(b('Secrets are kept secret.'), ' API tokens are stored only as fingerprints and shown once; the mail server password and two-factor secrets are stored encrypted.')),
      li(p(b('Backups are encrypted.'), ' The continuous database backups always are, and every offsite copy is encrypted with its own passphrase before it leaves the server.')),
      li(p(b('Nothing is sent to us.'), ' Tesria does not report to anyone. It only sends what you set up: email, offsite backups and webhooks.')),
    ),

    h(2, 'Limits on what content can do'),
    ul(
      li(p(b('Uploaded files cannot act as the site.'), ' A file someone attaches is served so that a browser will not run it as part of Tesria.')),
      li(p(b('Your network stays yours.'), ' Webhooks and link previews cannot reach private addresses, such as the server itself or other machines on your network, so a wiki page cannot be used to probe them.')),
      li(p(b('Only allowed sites are embedded.'), ' Pages can show videos and designs only from sites on the wiki’s allowed list.')),
      li(p(b('The browser is told what to trust.'), ' Tesria sends the security headers that stop other sites from framing it and stop injected scripts from running.')),
    ),

    h(2, 'Watching for trouble'),
    ul(
      li(p(b('Alerts.'), ' Every administrator is told, in the bell and by email once email is set up, about bursts of failed sign-ins, many accounts tried from one address, many pages removed quickly, a new administrator, a failed or overdue backup, and more. See ', pageLink('Security (administration)'), '.')),
      li(p(b('Blocking.'), ' An administrator can block an address straight from an alert, or a whole range of addresses, in ', ...adminAt('Security'), '.')),
      li(p(b('An audit log that cannot be quietly changed.'), ' Every administrative change is recorded, and each entry is chained to the one before, so editing or deleting one breaks the chain and is detected. Tesria itself runs with database access that cannot change the log, and every entry is also written to the server’s own log.')),
    ),

    h(2, 'What Tesria cannot protect against'),
    p('Some things are outside what any application can defend, and are the job of whoever runs the server:'),
    ul(
      li(p(b('A compromised server.'), ' Someone who controls the machine Tesria runs on controls Tesria.')),
      li(p(b('An administrator who means harm.'), ' Administrators are trusted by design. What they do is recorded in the audit log, and the owner decides what each role may do.')),
      li(p(b('A flood of traffic.'), ' Stopping an attack by sheer volume is the network’s job.')),
    ),
    p('Your part: keep Tesria up to date (', pageLink('Upgrading'), '), turn on two-factor for every administrator, keep an offsite copy of the backups, and, before letting the internet in, work through ', pageLink('Security hardening'), '.'),

    h(2, 'Reporting a vulnerability'),
    p('If you find a way around any of the above, please tell us privately first, so it can be fixed before anyone else learns of it. A weakness in Tesria is a weakness in every Tesria someone runs.'),
    ol(
      li(p(b('Report it privately,'), ' never in a public issue or post. Use GitHub’s private vulnerability reporting on the Tesria repository, or the contact in its ', c('SECURITY.md'), ' file.')),
      li(p(b('Include'), ' what you found, how to reproduce it, the version (', b('Administration'), ', ', b('About'), ' shows it), and what you think the impact is.')),
      li(p(b('Test only on your own Tesria.'), ' A proof of concept against your own instance is welcome; against anyone else’s it is not.')),
    ),
    p('You can expect an acknowledgement within a few days, a fix or a way to avoid the problem as fast as its severity warrants, and credit in the changelog unless you would rather not. Please give a fix a reasonable head start before writing about it.'),
  ))

  // ====================================================== License and credits
  await page('License and credits', null, doc(
    p('Tesria is open source: its code is public, and you are free to use it, change it and share it. This page says on what terms, and credits the open-source projects it is built on.'),

    h(2, 'The license'),
    p('Tesria is licensed under the ', b('Apache License, Version 2.0'), '. Copyright 2026 Brian Rodriguez. In plain terms:'),
    ul(
      li(p(b('You may'), ' use Tesria for anything, including in a business, run as many copies as you like, change it, and give or sell copies to others, changed or not.')),
      li(p(b('If you pass it on,'), ' include the license and the NOTICE file, and mark any files you changed.')),
      li(p(b('It comes as it is,'), ' without warranty: nobody promises it will suit your purpose, and nobody is liable if it goes wrong.')),
    ),
    p('That summary is not the license. The full text is in the ', c('LICENSE'), ' file with the source code, and at ', c('https://www.apache.org/licenses/LICENSE-2.0'), '.'),

    h(2, 'Built on'),
    p('Tesria stands on the work of many open-source projects, each under its own license. The notable ones, as listed in the NOTICE file:'),
    ul(
      li(p(b('The server:'), ' ASP.NET Core and Entity Framework Core (Apache-2.0 and MIT), Npgsql (PostgreSQL License), MailKit and MimeKit (MIT), Isopoh.Cryptography.Argon2 (CC0-1.0), Otp.NET (MIT) and SkiaSharp (MIT).')),
      li(p(b('The app in your browser:'), ' React (MIT), TipTap and ProseMirror (MIT), Yjs and Hocuspocus (MIT), Mermaid (MIT), KaTeX (MIT), lowlight and highlight.js (BSD-3-Clause), qrcode (MIT), and Vite and oxlint (MIT) to build it.')),
      li(p(b('The services around it:'), ' PostgreSQL (PostgreSQL License), pgBackRest (MIT), Caddy (Apache-2.0), restic (BSD-2-Clause), and Playwright and Chromium (Apache-2.0 and BSD-3-Clause) for PDF exports.')),
    ),
    p('The complete list, with exact versions, is in the source code: ', c('src/web/package-lock.json'), ', ', c('collab/package-lock.json'), ', and the package references in ', c('src/Api/Api.csproj'), '. Thank you to everyone who works on them.'),

    h(2, 'On this site'),
    ul(
      li(p('The video on the ', pageLink('Embed'), ' page is ', i('Big Buck Bunny'), ', © Blender Foundation, under the Creative Commons Attribution 3.0 license.')),
      li(p('Everyone and everything in Tesria Demo, the space this site’s pictures are taken in, is made up.')),
    ),
  ))
}
