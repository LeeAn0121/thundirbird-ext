# addons.thunderbird.net 등록 정보

ATN 업로드 화면에 그대로 붙여 넣는 텍스트이다.

## 기본 정보

| 항목 | 값 |
|---|---|
| Name (en) | Recipient Name Auto Fill |
| Name (ko) | 수신자 이름 자동 입력 |
| Add-on URL | `recipient-name-auto-fill` |
| Category | Message Composition |
| License | MIT License |
| Homepage | https://github.com/LeeAn0121/thundirbird-ext |
| Support site | https://github.com/LeeAn0121/thundirbird-ext/issues |
| Icon | `icons/icon-128.png` |

## Summary (en)

Inserts a greeting template into new mails and replies, and fills the recipient's address book name into it.

## Summary (ko)

새 메일과 답장에 인사 양식을 넣고, 받는 사람의 주소록 이름을 자동으로 입력한다.

## Description (en)

Writes the "To" recipient's name into your mail template automatically.

Features:
- Inserts a template at the top of new mails and replies.
- Replaces {{수신}} with the address book display name of the "To" recipients. The name updates when you change recipients.
- Replaces {{발신}}, {{회사}} and {{이메일}} with the name, organization and email of the sending identity.
- Edit the template on the add-on options page.
- If your signature already contains a "수신 :" line, the add-on fills only that line.
- Text that you edit by hand is not overwritten. Quoted text is not changed.

Privacy: all data stays on your computer. The add-on sends no network requests.

## Description (ko)

메일 양식에 받는 사람 이름을 자동으로 입력한다.

기능:
- 새 메일과 답장의 본문 맨 위에 양식을 넣는다.
- {{수신}}을 받는 사람의 주소록 표시 이름으로 바꾼다. 받는 사람이 바뀌면 이름도 갱신된다.
- {{발신}}, {{회사}}, {{이메일}}을 보내는 계정의 이름, 조직, 메일 주소로 바꾼다.
- 부가 기능 설정 화면에서 양식을 수정한다.
- 서명에 "수신 :" 줄이 이미 있으면 그 줄만 채운다.
- 직접 고친 이름은 덮어쓰지 않는다. 인용문은 바꾸지 않는다.

개인정보: 모든 데이터는 사용자 컴퓨터 안에서만 처리된다. 네트워크 요청을 보내지 않는다.

## Notes to Reviewer

- No minified or generated code. Source: https://github.com/LeeAn0121/thundirbird-ext
- `compose/fill-recipient.js` inserts the mail template with `DOMParser.parseFromString` (inert document). It removes `script`, `iframe`, `object`, `embed` elements and `on*` attributes, then imports the nodes. No `innerHTML` assignment. The HTML comes only from the user's own template on the options page (`storage.local`). Identity values are HTML-escaped in `background/main.js` (`escapeHtml`).
- `background/main.js` polls open compose tabs every 1 second, because Thunderbird has no "recipients changed" event. It only calls `compose.getComposeDetails` and `contacts.quickSearch` (results cached).
- Permissions: `compose` (read recipients, compose script), `addressBooks` (contact names), `accountsRead` (identity name and organization), `storage` (template settings).
- Test: open the options page, keep the default template, write a new mail, add a recipient from the address book. The "수신 :" line shows the contact name.
