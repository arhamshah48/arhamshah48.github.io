// The rounds of Spot the attack. Every name, computer and address is made up.
export const ROUNDS = [
  {
    log: 'Web requests', attack: "GET /products?id=12' OR '1'='1", name: 'SQL injection',
    normal: ['GET /products?id=12', 'GET /basket', 'GET /images/logo.png'],
    why: 'The added OR tries to make the database return every row.'
  },
  {
    log: 'File requests', attack: 'GET /files?name=../../etc/passwd', name: 'Path traversal',
    normal: ['GET /files?name=invoice.pdf', 'GET /files?name=photo.jpg', 'GET /files?name=menu.pdf'],
    why: 'Each ../ climbs out of the folder, towards a system file.'
  },
  {
    log: 'Sign-ins', attack: '09:20 Priya, Sydney', name: 'Impossible travel',
    normal: ['09:02 Priya, Toronto', '09:05 Sam, Toronto', '09:31 Lee, Montreal'], ordered: true,
    why: 'Nobody gets from Toronto to Sydney in 18 minutes.'
  },
  {
    log: 'Programs starting', attack: 'winword.exe opened powershell.exe', name: 'Malicious document',
    normal: ['explorer.exe opened chrome.exe', 'explorer.exe opened winword.exe', 'outlook.exe opened winword.exe'],
    why: 'Word rarely has a reason to open PowerShell. A macro often does.'
  },
  {
    log: 'Uploads', attack: '03:12 laptop-14 sent 48 GB', name: 'Data theft',
    normal: ['09:40 laptop-03 sent 14 MB', '11:05 laptop-14 sent 6 MB', '15:22 laptop-21 sent 90 MB'], ordered: true,
    why: 'Thousands of times the usual amount, in the middle of the night.'
  },
  {
    log: 'Account changes', attack: 'guest added to Administrators', name: 'Privilege escalation',
    normal: ['Lee changed their password', 'Priya added to Sales', 'Sam updated a phone number'],
    why: 'A guest account never needs control of the whole system.'
  },
  {
    log: 'New comments', attack: "<script>fetch('//x.example')</script>", name: 'Cross-site scripting',
    normal: ['Great post, thank you!', 'How do I reset this?', 'Does this work on a phone?'],
    why: 'It is code. On a careless site, every reader’s browser would run it.'
  }
];
