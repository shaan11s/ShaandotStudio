// Everything the characters say. Edit this file to update the game; you don't
// need to touch game.js. Each person stands at a "spot" that game.js places on
// the map (next to their building). Keep each line to a couple of sentences:
// long lines are split into pages automatically.
//
// link (optional): shown on the person's last page; press O (or tap it) to open.

window.RESUME = {
  people: [
    {
      spot: 'utd', char: 'P', color: '#ff8a1f', name: 'Professor',
      lines: [
        'Ah, Shaan! One of ours. He graduated from UT Dallas with a B.S. in Marketing in 2020.',
        'Then he came back for more: a Master of Science in Computer Science, finished December 2025.',
        'Marketing and code. You\'ll see that combo all over this town.',
      ],
    },
    {
      spot: 'pac', char: 'E', color: '#ff4d6a', name: 'Email Team',
      lines: [
        'Welcome to the AT&T Performing Arts Center! Shaan has been our Marketing Technology Associate Manager since April 2026.',
        'He automates our marketing processes and workflows so things run faster, with fewer mistakes.',
        'He built our email tools: paste event links, get finished email HTML. Builds that took most of a day now take minutes.',
        'Which means way more time for us to proof before a send.',
      ],
      link: { label: 'Email Tool', url: 'https://shaandotstudio.com/email-tool.html' },
    },
    {
      spot: 'studio', char: 'S', color: '#f2f2f2', name: 'Shaan.Studio',
      lines: [
        'This is Shaan.Studio, where Shaan makes logos, websites and games.',
        'Including the one you\'re playing right now. Version 2.0: all text, no sprites.',
      ],
      link: { label: 'Shaan.Studio', url: 'https://shaandotstudio.com' },
    },
    {
      spot: 'ballet', char: 'D', color: '#c77dff', name: 'Dancer',
      lines: [
        '¡Hola! Shaan was our Digital Marketing Analyst at Anita N. Martinez Ballet Folklorico from 2020 to 2022.',
        'He pulled our audience, donor and event records into one CRM, and ran our newsletters and event emails.',
        'His Google Analytics and Excel trend reports helped cut drop-off rates by 50%.',
        'And since May 2026 he\'s back with us, on the Board of Advisors.',
      ],
    },
    {
      spot: 'tch', char: 'T', color: '#2ec4b6', name: 'Ops Lead',
      lines: [
        'Shaan worked with us at Take Command Health in Specialized Operations Support, a contract role from December 2025 to March 2026.',
        'He ran data validation queries and system audits to catch health plan setup errors before they reached anyone downstream.',
        'He also wrote the SOPs that made our carrier portal work much easier to learn.',
      ],
    },
    {
      spot: 'sign', char: '¶', color: '#e9c46a', name: 'Skills Board',
      lines: [
        'EMAIL & CRM: HubSpot, email campaign management, A/B testing.',
        'ANALYTICS & WEB: Google Analytics, Google Tag Manager, Excel, Tableau, JavaScript, Python, SQL.',
        'AUTOMATION & AI: custom model development, workflow automation, PyTorch, TensorFlow, scikit-learn.',
        'TOOLS: WordPress, Microsoft 365, Flask, MySQL, GitHub.',
      ],
    },
    {
      spot: 'mailbox', char: '¤', color: '#8ecae6', name: 'Mailbox',
      lines: [
        'A note is taped inside: "Want to work together? Find Shaan on LinkedIn or GitHub, or at shaandotstudio.com."',
      ],
      link: { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ShaanSekhon' },
    },
    {
      spot: 'v1', char: '@', color: '#8a8a8a', name: 'Old Hero',
      lines: [
        'Psst. I\'m the hero from Resume Game 1.0.',
        'Back in my day every NPC looked exactly like me. Now everyone\'s a letter. Progress!',
      ],
    },
  ],

  finale: {
    char: '★', color: '#ffd23f', name: 'Narrator',
    lines: [
      'You met everyone in town. That\'s the whole resume!',
      'Thanks for playing. Keep walking around as long as you like.',
    ],
  },
};
