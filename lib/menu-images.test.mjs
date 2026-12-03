import test from 'node:test';
import assert from 'node:assert/strict';
import {menuImageMime,validMenuImageId,menuImageKey} from './menu-images.ts';
test('only allow raster signatures, independent of extension or claimed MIME',()=>{
 assert.equal(menuImageMime(Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0])),'image/png');
 assert.equal(menuImageMime(Uint8Array.from([255,216,255,0,0,0,0,0,0,0,0,0])),'image/jpeg');
 assert.equal(menuImageMime(new TextEncoder().encode('RIFF0000WEBP')),'image/webp');
 assert.equal(menuImageMime(new TextEncoder().encode('<svg onload="alert(1)">')),null);
 assert.equal(menuImageMime(new TextEncoder().encode('%PDF-1.00000')),null);
 assert.equal(menuImageMime(Uint8Array.from([137,80,78,71])),null);
});
test('scope keys to owner and shop and reject path-like menu identifiers',()=>{
 assert.ok(validMenuImageId('mp'));assert.ok(validMenuImageId('dfc17a3e-7343-4a34-bba6-791f4fc27c8b'));
 for(const id of ['../other','x/y','','x?shop=other','x'.repeat(81)])assert.equal(validMenuImageId(id),false);
 assert.notEqual(menuImageKey('a','default','mp'),menuImageKey('b','default','mp'));
 assert.notEqual(menuImageKey('a','one','mp'),menuImageKey('a','two','mp'));
});
