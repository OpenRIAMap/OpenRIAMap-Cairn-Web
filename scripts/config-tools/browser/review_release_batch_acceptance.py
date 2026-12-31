"""Drive the real release panel using isolated review service ports."""
import json
from browser_check import APP_URL, OUT, Browser

assert APP_URL.startswith('http://127.0.0.1:')
b = Browser()
b.call('Network.enable')
b.call('Network.setBlockedURLs', {'urls': ['https://*']})
checks = []
for scenario in ('duplicate', 'write-delete', 'reselect'):
    source = 'duplicate' if scenario == 'duplicate' else 'write-delete'
    b.call('Page.navigate', {'url': APP_URL + '/scripts/browser/fixtures/review-release-batch.html?scenario=' + source})
    b.wait("document.body.innerText.includes('Release batch B.zip')")
    b.click('全选可发布包')
    b.click('发布前检查')
    if scenario != 'duplicate':
        b.wait("Boolean(document.querySelector('[data-publication-status=continue]'))")
        assert b.evaluate("publicationCounts.writes===1 && publicationCounts.lookups===1")
        b.click('继续预检')
    b.wait("document.body.innerText.includes('ZTEST') && document.body.innerText.includes('revision-a') && document.body.innerText.includes('revision-b')")
    publish = "[...document.querySelectorAll('button')].find(el=>el.textContent.trim()==='发布')"
    if scenario == 'duplicate':
        assert b.evaluate(publish + '.disabled')
        b.screenshot('review-release-duplicate-blocked.png')
    elif scenario == 'write-delete':
        b.click('发布')
        dialog = "document.querySelector('[role=dialog][aria-labelledby=review-confirmation-title]')"
        b.wait(f"Boolean({dialog})")
        confirm = f"[...{dialog}.querySelectorAll('button')].find(el=>el.textContent.trim()==='确认发布')"
        assert b.evaluate(confirm + '.disabled')
        assert b.evaluate(f"{dialog}.innerText.includes('跳过') && {dialog}.innerText.includes('revision-b')")
        b.screenshot('review-release-write-delete-confirmation.png')
        b.evaluate(f"{dialog}.querySelector('input[type=checkbox]').click()")
        b.click('确认发布')
        b.wait("Boolean(document.querySelector('#release-result').textContent)")
        result = json.loads(b.evaluate("document.querySelector('#release-result').textContent"))
        assert result['acceptedWriteDeleteReportSha256'] == result['precheckReportSha256'] == 'a' * 64
    else:
        b.evaluate("[...document.querySelectorAll('input[type=checkbox]')].find(e=>e.checked).click()")
        b.wait(publish + '.disabled')
        b.click('发布前检查')
        b.wait("document.body.innerText.includes('发布前检查通过。')")
        assert not b.evaluate(publish + '.disabled')
    checks.append(scenario)

for reload_after_timeout in (False, True):
    b.call('Page.navigate', {'url': APP_URL + '/scripts/browser/fixtures/review-release-batch.html?scenario=delayed'})
    b.wait("document.body.innerText.includes('Release batch B.zip')")
    b.click('全选可发布包')
    b.click('发布前检查')
    b.wait("Boolean(document.querySelector('[data-publication-status=checking]'))")
    assert b.evaluate("publicationCounts.writes===1")
    if reload_after_timeout:
        b.call('Page.reload')
    b.wait("document.body.innerText.includes('已找回原检查报告')")
    assert not b.evaluate(publish + '.disabled')
    assert b.evaluate("publicationCounts.writes")==int(not reload_after_timeout)
    b.click('发布')
    b.click('确认发布')
    b.wait("document.body.innerText.includes('发布 ID：review-progress-fixture')")
    assert b.evaluate("publicationCounts.confirms===1 && publicationCounts.lookups>=2")
    assert b.evaluate("document.querySelector('[data-publication-history]').textContent.includes('14290496-881b-4145-b53d-b8a57f0b15b9')")
    assert not b.evaluate("document.body.innerText.includes('发布未进入执行队列')")
    checks.append('reopen' if reload_after_timeout else 'slow')
    b.screenshot('review-original-'+checks[-1]+'.png')

b.call('Page.navigate', {'url': APP_URL + '/scripts/browser/fixtures/review-release-batch.html?scenario=expiry'})
b.wait("document.body.innerText.includes('Release batch B.zip')")
b.click('全选可发布包')
b.click('发布前检查')
b.wait("Boolean(document.querySelector('[data-release-expiry]'))")
b.click('发布')
confirm="[...document.querySelectorAll('button')].find(el=>el.textContent.trim()==='确认发布')"
b.wait("!!("+confirm+") && !"+confirm+".disabled")
b.wait(confirm+".disabled",7)
b.evaluate(confirm+".click()")
assert b.evaluate('publicationCounts.confirms===0')
checks.append('expiry-while-confirming')

for scenario in ('progress-reason', 'progress-unknown', 'progress-legacy', 'progress-running'):
    b.call('Page.navigate', {'url': APP_URL + '/scripts/browser/fixtures/review-release-batch.html?scenario=' + scenario})
    b.wait("document.body.innerText.includes('Release batch B.zip')")
    b.click('全选可发布包')
    b.click('发布前检查')
    b.wait("document.body.innerText.includes('发布前检查通过。')")
    b.click('发布')
    b.click('确认发布')
    b.wait("document.body.innerText.includes('发布 ID：review-progress-fixture')")
    # The actual shared panel is tested through its rendered title container.
    text = "[...document.querySelectorAll('[data-draggable-title]')].find(e=>e.textContent==='发布进度').parentElement.parentElement.innerText"
    if scenario == 'progress-running':
        b.wait(text + ".includes('正在执行发布；以下显示服务端实际阶段。')")
        assert not b.evaluate(text + ".includes('本次发布已停止')")
    else:
        b.wait(text + ".includes('本次发布已停止')")
        assert not b.evaluate(text + ".includes('正在执行发布；以下显示服务端实际阶段。')")
        if scenario == 'progress-reason':
            b.wait(text + ".includes('来源更新计划已变化') && " + text + ".includes('review-source-plan-changed')")
        elif scenario == 'progress-unknown':
            b.wait(text + ".includes('fixture-unrecognized-recheck')")
        else:
            b.wait(text + ".includes('重新执行发布前检查')")
    b.screenshot('review-' + scenario + '.png')
    checks.append(scenario)
assert not b.errors, b.errors
(OUT / 'review-release-batch-browser.json').write_text(json.dumps({'checks': checks, 'runtimeErrors': b.errors}, indent=2), encoding='utf-8')
print(json.dumps(checks))
