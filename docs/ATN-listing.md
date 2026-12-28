# addons.thunderbird.net 등록 정보

ATN에 제출한 등록 정보이다. 등록 정보를 바꾸면 이 문서도 같이 고친다.

## 제출 기록

| 버전 | 제출일 | 배포 방식 | 상태 |
|---|---|---|---|
| 1.1.1 | 2026-12-28 | On this site (공개 등록) | 검토 대기 |

## 기본 정보

| 항목 | 값 |
|---|---|
| Name | 수신자 이름 자동 입력 |
| Add-on URL | `recipient-name-auto-fill` |
| Category | 메시지 작성 (Message Composition) |
| License | MIT License |
| Support email | (비움. 입력한 주소는 공개된다.) |
| Support website | https://github.com/LeeAn0121/thundirbird-ext/issues |
| Privacy policy | 없음 (데이터를 수집하거나 전송하지 않는다.) |
| Source code | 제출하지 않음 (압축하거나 변환한 코드가 없다.) |
| Icon | `icons/icon-128.png` (ATN에 표시되지 않으면 "Media"에서 직접 올린다.) |

## Summary

```
새 메일과 답장에 인사 양식을 넣고, 받는 사람의 주소록 이름을 자동으로 입력합니다.
```

## Description

```
메일 양식에 받는 사람 이름을 자동으로 입력합니다.

기능
- 새 메일과 답장의 본문 맨 위에 인사 양식을 넣습니다.
- {{수신}} 자리에 받는 사람의 주소록 이름을 넣습니다. 받는 사람을 바꾸면 이름도 바뀝니다.
- {{발신}}, {{회사}}, {{이메일}} 자리에 보내는 계정의 이름, 조직, 메일 주소를 넣습니다.
- 부가 기능 설정 화면에서 양식을 수정할 수 있습니다.
- 서명에 "수신 :" 줄이 이미 있으면 그 줄만 채웁니다.
- 직접 고친 이름은 덮어쓰지 않습니다. 인용문은 바꾸지 않습니다.

기본 양식
수신 : {{수신}}
발신 : {{회사}} {{발신}}

안녕하세요
{{회사}} {{발신}} 입니다

개인정보
모든 데이터는 사용자 컴퓨터 안에서만 처리됩니다. 외부로 아무것도 전송하지 않습니다.
```

## Release notes

| 버전 | 내용 |
|---|---|
| 1.1.1 | 첫 버전입니다. |

## Notes to Reviewer

검토자용 메모는 영어로 쓴다.

```
- No minified or generated code. Source: https://github.com/LeeAn0121/thundirbird-ext
- `compose/fill-recipient.js` inserts the mail template with `DOMParser.parseFromString` (inert document). It removes `script`, `iframe`, `object`, `embed` elements and `on*` attributes, then imports the nodes. No `innerHTML` assignment. The HTML comes only from the user's own template on the options page (`storage.local`). Identity values are HTML-escaped in `background/main.js` (`escapeHtml`).
- `background/main.js` polls open compose tabs every 1 second, because Thunderbird has no "recipients changed" event. It only calls `compose.getComposeDetails` and `contacts.quickSearch` (results cached).
- Permissions: `compose` (read recipients, compose script), `addressBooks` (contact names), `accountsRead` (identity name and organization), `storage` (template settings).
- Test: open the options page, keep the default template, write a new mail, add a recipient from the address book. The "수신 :" line shows the contact name.
- The 3 "Invalid permissions" warnings are Thunderbird-only permissions (compose, addressBooks, accountsRead) unknown to the Firefox-based linter.
```

## 검사 결과 (1.1.1)

- 오류 0개, 경고 3개.
- 경고 3개는 `compose`, `addressBooks`, `accountsRead` 권한이다. Firefox 기준 검사기가 Thunderbird 전용 권한을 모르기 때문에 생긴다. 이 권한은 뺄 수 없다.

## 새 버전 제출 순서

1. `manifest.json`의 `version`을 올린다. 같은 버전 번호는 다시 쓸 수 없다.
2. `python build.py`를 실행한다.
3. ATN 개발자 허브 > 부가 기능 > "Upload New Version"에서 `dist/recipient-fill.xpi`를 올린다.
4. 위 "Release notes" 표에 새 버전 내용을 추가하고 커밋한다.
5. `git tag v<버전>` 후 `git push origin v<버전>`을 실행한다.
