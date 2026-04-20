# AlterPerks · Supabase Email Template Skill

## How to run this skill

In a new Claude Code session say:

> `Run @SKILL-EMAIL-TEMPLATES.md`

Claude must PATCH every template below to the Supabase Management API. Read the
PAT from `.env.local` → `SUPABASE_ACCESS_TOKEN`. Verify each update by
re-reading `/v1/projects/{ref}/config/auth`.

---

## Branding the templates inherit

- Primary green: `#00A54F`
- Primary green (hover/darker): `#008A42`
- Gold accent: `#FFD700`
- Ink: `#1D1D1B`
- Ink muted: `#4B4B4A`
- Background: `#FAFAF9`
- Card: `#FFFFFF`
- Border: `#E5E7EB`

- Signature: "The AlterPerks team"
- Support email: `support@alterperks.com` (update once the mailbox exists)
- Tagline: "Earn rewards. Beat the rush. Save the planet."
- Wordmark appears at the top of every email in bold Arial/Helvetica (email-safe)

---

## How to apply each template via API

The Supabase Management API uses these field names on `PATCH /v1/projects/{ref}/config/auth`:

| Template              | Subject field                     | Content field                     |
| --------------------- | --------------------------------- | --------------------------------- |
| Confirm sign up       | `mailer_subjects_confirmation`    | `mailer_templates_confirmation_content`     |
| Invite user           | `mailer_subjects_invite`          | `mailer_templates_invite_content`           |
| Magic link            | `mailer_subjects_magic_link`      | `mailer_templates_magic_link_content`       |
| Change email address  | `mailer_subjects_email_change`    | `mailer_templates_email_change_content`     |
| Reset password        | `mailer_subjects_recovery`        | `mailer_templates_recovery_content`         |
| Reauthentication      | `mailer_subjects_reauthentication`| `mailer_templates_reauthentication_content` |

Security templates (Password changed, Email changed, Phone changed, MFA
added/removed) are managed separately in Supabase Studio under
**Authentication → Emails → Security** and at this time the Management API
does not expose them. Paste the HTML bodies below manually into the Studio
editor for those five.

Example PATCH:
```bash
curl -sS -X PATCH \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  --data @./payload.json \
  "https://api.supabase.com/v1/projects/$SUPABASE_PROJECT_REF/config/auth"
```

Where `payload.json` is a single object with the key/value pairs for all fields
you're updating (can be batched).

---

## Shared HTML wrapper

Every email body uses the same wrapper. Replace `{{CONTENT_BLOCK}}` with the
template-specific body below.

```html
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AlterPerks</title>
</head>
<body style="margin:0; padding:0; background:#FAFAF9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color:#1D1D1B;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FAFAF9;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px; width:100%; background:#FFFFFF; border-radius:20px; overflow:hidden; border:1px solid #E5E7EB;">
          <!-- Header -->
          <tr>
            <td style="background:#00A54F; padding:28px 32px; text-align:center;">
              <div style="display:inline-block; vertical-align:middle;">
                <span style="display:inline-block; width:40px; height:40px; background:#FFD700; border-radius:50%; line-height:40px; color:#1D1D1B; font-weight:900; font-size:22px; font-family:Arial, Helvetica, sans-serif;">P</span>
              </div>
              <div style="color:#FFFFFF; font-size:26px; font-weight:900; letter-spacing:-0.5px; margin-top:12px; font-family:Arial, Helvetica, sans-serif;">AlterPerks</div>
              <div style="color:rgba(255,255,255,0.85); font-size:13px; margin-top:6px;">Earn rewards. Beat the rush. Save the planet.</div>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px 32px 24px 32px; color:#1D1D1B; font-size:16px; line-height:1.55;">
              {{CONTENT_BLOCK}}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 32px 32px 32px; border-top:1px solid #E5E7EB; color:#4B4B4A; font-size:12px; line-height:1.5;">
              Didn't request this? You can safely ignore this email.<br/>
              Need help? Reach us at <a href="mailto:support@alterperks.com" style="color:#00A54F; text-decoration:none;">support@alterperks.com</a>.<br/><br/>
              © AlterPerks Limited · Made for London commuters.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

### Re-used button snippet

```html
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
  <tr>
    <td style="border-radius:14px; background:#00A54F;">
      <a href="{{ACTION_URL}}" style="display:inline-block; padding:14px 28px; color:#FFFFFF; text-decoration:none; font-weight:700; font-size:15px; border-radius:14px;">{{BUTTON_LABEL}}</a>
    </td>
  </tr>
</table>
```

---

## 1. Confirm sign up (`mailer_templates_confirmation_content`)

**Subject**: `Welcome to AlterPerks — confirm your email`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800; color:#1D1D1B;">Welcome aboard{{ if .Data.name }}, {{ .Data.name }}{{ end }}</h1>
<p style="margin:0 0 16px 0;">You're one click away from earning perks every time you travel off-peak on the tube. Tap the button below to confirm your email and unlock your account.</p>

<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
  <tr><td style="border-radius:14px; background:#00A54F;">
    <a href="{{ .ConfirmationURL }}" style="display:inline-block; padding:14px 28px; color:#FFFFFF; text-decoration:none; font-weight:700; font-size:15px; border-radius:14px;">Confirm my email</a>
  </td></tr>
</table>

<p style="margin:20px 0 8px 0; color:#4B4B4A; font-size:14px;">Or paste this link into your browser:</p>
<p style="margin:0 0 20px 0; font-size:13px; word-break:break-all;"><a href="{{ .ConfirmationURL }}" style="color:#00A54F;">{{ .ConfirmationURL }}</a></p>

<p style="margin:0 0 8px 0; padding:12px 16px; background:#E6F7EE; border-radius:12px; color:#1D1D1B; font-size:14px;">
  <strong>Pro tip:</strong> commute just 30 minutes later and you start earning perks redeemable at Costa, Pret, Greggs, PureGym and more.
</p>
```

---

## 2. Invite user (`mailer_templates_invite_content`)

**Subject**: `You're invited to AlterPerks`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800;">You've been invited</h1>
<p style="margin:0 0 16px 0;">Someone thought you'd love AlterPerks — the rewards app that pays you back for travelling off-peak on the London tube.</p>

<p style="margin:0 0 20px 0;">Accept your invite to set up your account and start earning perks from day one.</p>

<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
  <tr><td style="border-radius:14px; background:#00A54F;">
    <a href="{{ .ConfirmationURL }}" style="display:inline-block; padding:14px 28px; color:#FFFFFF; text-decoration:none; font-weight:700; font-size:15px; border-radius:14px;">Accept invite</a>
  </td></tr>
</table>

<p style="margin:20px 0 0 0; color:#4B4B4A; font-size:13px;">This invite will expire if you don't use it soon. Paste this link into your browser if the button isn't working:<br/>
<a href="{{ .ConfirmationURL }}" style="color:#00A54F;">{{ .ConfirmationURL }}</a></p>
```

---

## 3. Magic link (`mailer_templates_magic_link_content`)

**Subject**: `Your AlterPerks sign-in link`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800;">Here's your sign-in link</h1>
<p style="margin:0 0 16px 0;">One tap below signs you into AlterPerks on this device. No password needed.</p>

<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
  <tr><td style="border-radius:14px; background:#00A54F;">
    <a href="{{ .ConfirmationURL }}" style="display:inline-block; padding:14px 28px; color:#FFFFFF; text-decoration:none; font-weight:700; font-size:15px; border-radius:14px;">Sign in to AlterPerks</a>
  </td></tr>
</table>

<p style="margin:20px 0 0 0; color:#4B4B4A; font-size:13px;">The link expires in 60 minutes and can only be used once. If you didn't request this, delete this email and nothing will happen.</p>
```

---

## 4. Change email address (`mailer_templates_email_change_content`)

**Subject**: `Confirm your new AlterPerks email`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800;">Confirm your new email</h1>
<p style="margin:0 0 16px 0;">You recently asked to change the email linked to your AlterPerks account.</p>

<p style="margin:0 0 8px 0; padding:12px 16px; background:#F3F4F6; border-radius:12px; color:#1D1D1B; font-size:14px;">
  <strong>New address:</strong> {{ .NewEmail }}<br/>
  <strong>Old address:</strong> {{ .Email }}
</p>

<p style="margin:20px 0 16px 0;">Tap the button below to confirm the switch. Until you confirm, your original email stays on the account.</p>

<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
  <tr><td style="border-radius:14px; background:#00A54F;">
    <a href="{{ .ConfirmationURL }}" style="display:inline-block; padding:14px 28px; color:#FFFFFF; text-decoration:none; font-weight:700; font-size:15px; border-radius:14px;">Confirm new email</a>
  </td></tr>
</table>

<p style="margin:20px 0 0 0; color:#4B4B4A; font-size:13px;">Didn't request this? Your account is still safe — just ignore this email.</p>
```

---

## 5. Reset password (`mailer_templates_recovery_content`)

**Subject**: `Reset your AlterPerks password`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800;">Reset your password</h1>
<p style="margin:0 0 16px 0;">We got a request to reset the password for your AlterPerks account. Tap the button below to set a new one.</p>

<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
  <tr><td style="border-radius:14px; background:#00A54F;">
    <a href="{{ .ConfirmationURL }}" style="display:inline-block; padding:14px 28px; color:#FFFFFF; text-decoration:none; font-weight:700; font-size:15px; border-radius:14px;">Choose a new password</a>
  </td></tr>
</table>

<p style="margin:20px 0 8px 0; color:#4B4B4A; font-size:14px;">This link expires in 60 minutes for your security.</p>

<p style="margin:0; padding:12px 16px; background:#FEF3C7; border-radius:12px; color:#1D1D1B; font-size:14px;">
  <strong>Didn't request this?</strong> Your password hasn't changed yet. Ignore this email and consider changing your password if you think someone else has access to your mailbox.
</p>
```

---

## 6. Reauthentication (`mailer_templates_reauthentication_content`)

**Subject**: `Quick identity check for AlterPerks`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800;">Confirm it's really you</h1>
<p style="margin:0 0 16px 0;">Before we let that action go through, we need to make sure it's actually you at the keyboard.</p>

<p style="margin:20px 0 8px 0; color:#4B4B4A; font-size:14px;">Your one-time code:</p>
<p style="margin:0 0 24px 0; font-size:28px; letter-spacing:6px; font-weight:800; font-family: 'Courier New', monospace; background:#E6F7EE; padding:16px; border-radius:12px; text-align:center;">{{ .Token }}</p>

<p style="margin:0 0 16px 0;">Enter this code in the AlterPerks app to continue. It expires in 10 minutes.</p>

<p style="margin:0; padding:12px 16px; background:#FEF3C7; border-radius:12px; color:#1D1D1B; font-size:14px;">
  <strong>Didn't start this?</strong> Someone may be trying to access your account. Change your password immediately.
</p>
```

---

## Security emails (set manually in Studio)

Supabase Studio → **Authentication** → **Emails** → **Security**.
Paste each HTML block inside the wrapper above.

---

### 7. Password changed

**Subject**: `Your AlterPerks password was just changed`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800;">Password changed</h1>
<p style="margin:0 0 16px 0;">The password for your AlterPerks account ({{ .Email }}) was changed a moment ago.</p>

<p style="margin:20px 0 16px 0; padding:16px; background:#E6F7EE; border-radius:12px;">
  <strong>Was this you?</strong> No action needed — carry on earning perks.
</p>

<p style="margin:0 0 12px 0;"><strong>Not you?</strong> Secure your account now:</p>
<ol style="margin:0 0 16px 20px; padding:0; color:#1D1D1B;">
  <li style="margin-bottom:6px;">Reset your password immediately.</li>
  <li style="margin-bottom:6px;">Sign out of every device from Profile → Settings → Account.</li>
  <li style="margin-bottom:6px;">Check your email account for unfamiliar activity.</li>
</ol>

<p style="margin:0; color:#4B4B4A; font-size:13px;">Still worried? Email <a href="mailto:support@alterperks.com" style="color:#00A54F;">support@alterperks.com</a> and we'll help you lock things down.</p>
```

---

### 8. Email address changed

**Subject**: `Your AlterPerks email address has changed`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800;">Email address updated</h1>
<p style="margin:0 0 16px 0;">We've updated the email on your AlterPerks account.</p>

<p style="margin:0 0 20px 0; padding:12px 16px; background:#F3F4F6; border-radius:12px; color:#1D1D1B; font-size:14px;">
  <strong>Previous:</strong> {{ .Email }}<br/>
  <strong>New:</strong> {{ .NewEmail }}
</p>

<p style="margin:20px 0 16px 0; padding:16px; background:#E6F7EE; border-radius:12px;">
  <strong>Was this you?</strong> All set — future emails go to your new address.
</p>

<p style="margin:0 0 8px 0;"><strong>Not you?</strong> Act fast: reply to this email or contact <a href="mailto:support@alterperks.com" style="color:#00A54F;">support@alterperks.com</a> within 24 hours so we can reverse the change.</p>
```

---

### 9. Phone number changed

**Subject**: `Your AlterPerks phone number has changed`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800;">Phone number updated</h1>
<p style="margin:0 0 16px 0;">The phone number attached to your AlterPerks account was just changed.</p>

<p style="margin:20px 0 16px 0; padding:16px; background:#E6F7EE; border-radius:12px;">
  <strong>Was this you?</strong> Perfect — verification codes will now be sent to your new number.
</p>

<p style="margin:0 0 8px 0;"><strong>Not you?</strong> Your account may be at risk. Reset your password immediately, then email <a href="mailto:support@alterperks.com" style="color:#00A54F;">support@alterperks.com</a> so we can help.</p>
```

---

### 10. Multi-factor authentication method added

**Subject**: `New sign-in protection added to your AlterPerks account`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800;">Extra security enabled</h1>
<p style="margin:0 0 16px 0;">A new multi-factor authentication method was added to your AlterPerks account ({{ .Email }}).</p>

<p style="margin:20px 0 16px 0; padding:16px; background:#E6F7EE; border-radius:12px;">
  <strong>Nice work.</strong> From now on, signing in will require both your password and a one-time code. That's one of the strongest protections you can add.
</p>

<p style="margin:0 0 8px 0;"><strong>Didn't add this?</strong> Someone else may have access to your account. Reset your password right away and email <a href="mailto:support@alterperks.com" style="color:#00A54F;">support@alterperks.com</a>.</p>
```

---

### 11. Multi-factor authentication method removed

**Subject**: `Sign-in protection was removed from your AlterPerks account`

**Content block**:
```html
<h1 style="margin:0 0 12px 0; font-size:24px; font-weight:800;">A security factor was removed</h1>
<p style="margin:0 0 16px 0;">A multi-factor authentication method was just removed from your AlterPerks account ({{ .Email }}).</p>

<p style="margin:20px 0 16px 0; padding:16px; background:#FEF3C7; border-radius:12px;">
  <strong>Was this you?</strong> Your account is now protected only by your password. Consider adding a new MFA method from Profile → Settings → Account.
</p>

<p style="margin:0 0 8px 0;"><strong>Not you?</strong> Re-enable MFA immediately and reset your password. If you need help, email <a href="mailto:support@alterperks.com" style="color:#00A54F;">support@alterperks.com</a>.</p>
```

---

## Execution script (auth templates only)

`scripts/apply-email-templates.mjs` should:

1. Read `.env.local` for `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_REF`.
2. Read each HTML block from this file (or from `supabase/email-templates/*.html`
   if you split them out).
3. Build one PATCH payload with all 6 `mailer_subjects_*` + 6
   `mailer_templates_*_content` keys.
4. POST it to `/v1/projects/{ref}/config/auth`.
5. GET the config back and confirm each field non-empty + contains
   `AlterPerks`.

Security templates (7–11) are pasted manually in Studio.

---

## Acceptance criteria

- [ ] All 6 authentication emails updated via Management API
- [ ] All 5 highlighted security emails updated via Studio
- [ ] Sending a test signup from the app arrives with AlterPerks green header
- [ ] Subjects match the specifications above
- [ ] Buttons are clickable in Gmail, Outlook (web), Apple Mail
- [ ] Dark-mode clients (iOS Mail in dark mode) render text legibly — no pure
      black text on dark backgrounds (the `color` attributes above force
      readable contrast)
- [ ] No broken `{{ .Token }}` / `{{ .ConfirmationURL }}` / `{{ .Email }}`
      placeholders in delivered emails
