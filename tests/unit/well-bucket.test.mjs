import test from 'node:test'
import assert from 'node:assert/strict'
import {createBucket, pullBucket, advanceBucket, BUCKET_TRAVEL} from '../../src/world/wellBucket.js'

test('drawing water requires two separate pulls and rewards once, at the rim',()=>{
  const bucket=createBucket()
  assert.ok(pullBucket(bucket))
  assert.equal(pullBucket(bucket),false)
  assert.equal(advanceBucket(bucket,BUCKET_TRAVEL/2),false)
  assert.equal(bucket.depth,.5)
  assert.equal(advanceBucket(bucket,BUCKET_TRAVEL),false)
  assert.equal(bucket.phase,'full')
  assert.equal(advanceBucket(bucket,100),false)
  assert.ok(pullBucket(bucket))
  assert.equal(pullBucket(bucket),false)
  assert.equal(advanceBucket(bucket,BUCKET_TRAVEL),true)
  assert.equal(bucket.depth,0)
  assert.equal(advanceBucket(bucket,10),false)
})
