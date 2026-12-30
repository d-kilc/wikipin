# 16. One site, at wikipin.app

2026-12-30

**What we chose.** The site that friends were testing gets its own address, `wikipin.app`. The address from AWS and `www.wikipin.app` lead there. The brief wanted a second site for this, so that one stays for testing.

**Why**

- **A second site would double everything:** two buckets for the game and two for puzzles, two firewalls, two uploads a day. For one person, that is more to look after than it is worth.
- **There is a test before every release anyway.** The browser tests play whole games on the built site, and a release waits until the owner approves it.
- The setup is one piece of code. If a second site is needed one day, it is a few more lines.

**How the address works**

- **GoDaddy sold the domain, and AWS answers for it.** A bare domain without "www" can only lead to CloudFront from AWS's own DNS service, Route 53. So GoDaddy only knows AWS's four name servers.
- **The certificate is free and renews itself.** AWS proves with a record in the domain that it belongs to us, and does so again before each renewal. That only works as long as the name servers stay the same.
- **The address book of the domain is a stack of its own,** `WikipinDomain`. A new one would get other name servers, so it can't be deleted by accident.
- **Only pages move to the new address.** Files stay at the old one too, so a game that was open during the move keeps working.
- It costs nothing extra. CloudFront's Free plan includes one domain, with its DNS and its certificate.

**Careful points**

- Saved games belong to an address, so they didn't move along. Only the owner had played by then.
- Browsers never open a `.app` address without encryption. If the certificate ever failed, nobody could click past the warning.
- The domain is paid until 2027-12-30. If it isn't renewed, the site is gone.

**What else we considered**

- **DNS at GoDaddy.** Only `www.wikipin.app` could lead to CloudFront then, and the bare domain would need GoDaddy's forwarding.
- **Moving the domain itself to AWS.** A domain can't be moved in its first 60 days, and it brings nothing now.
