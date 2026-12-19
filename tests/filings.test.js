import test from 'node:test'
import assert from 'node:assert/strict'
import { filings } from '../src/filings.js'

test('no placeholder for blank, missing or malformed filings', () => {
  assert.deepEqual(filings({}), [])
  assert.deepEqual(filings({ icp: '  ', policeBeian: null }), [])
  assert.deepEqual(filings({ icp: false, policeBeian: {} }), [])
})
test('filings render independently with fixed query destinations', () => {
  const icp = '测试ICP备000000号-1'
  const policeBeian = '测试公网安备 00000000000000 号'
  assert.deepEqual(filings({ icp: ' ' + icp + ' ' }), [{ label: icp, href: 'https://beian.miit.gov.cn/' }])
  assert.deepEqual(filings({ policeBeian }), [
    { badge: true, label: policeBeian, href: 'https://beian.mps.gov.cn/#/query/webSearch?code=00000000000000' },
  ])
  assert.deepEqual(filings({ icp, policeBeian }).map((item) => !!item.badge), [false, true])
  assert.deepEqual(
    filings({ icp, policeBeian }, '<a>' + icp + '</a><p>' + policeBeian.replaceAll(' ', '&nbsp;') + '</p>'),
    [],
  )
})
