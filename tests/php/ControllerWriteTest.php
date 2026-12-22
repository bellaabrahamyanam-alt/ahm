<?php
/**
 * The HTTP answers of the controller that ControllerTest does not pin yet: every write route (who is refused, what a
 * form post or a broken body gets), the image route and the data routes (ETag, 304, 404), and the net under it all (500).
 * Same stand-ins as ControllerTest (no phpBB). The status codes and error texts are the contract of the JS client.
 */
namespace ahm\map\tests;

use ahm\map\service\store;

$PLACE = ['place' => ['lat' => 40, 'lon' => 44, 'type' => 'village', 'names' => [['lang' => 'en', 'name' => 'Newville']]]];

/** a visitor with a request that also answers If-None-Match */
function cached_visitor($root, $inm, $uid = 2, $admin = true)
{
    $r = new class extends \phpbb\request\request {
        public $inm = '';
        public function server($k, $d = '')
        {
            return $k === 'HTTP_IF_NONE_MATCH' ? $this->inm : parent::server($k, $d);
        }
    };
    $r->inm = $inm;
    $a = new \phpbb\auth\auth();
    $a->admin = $admin;
    $u = new \phpbb\user();
    $u->data['user_id'] = $uid;
    return new TestController($a, new \phpbb\controller\helper(), $r, $u, new \phpbb\path_helper(), $root, 'members');
}

function err($r)
{
    return json_decode($r->content, true)['error'] ?? '';
}

// ---- every write route: guest 401, no rights 403, form post 415, broken body 400 ----
test('write routes: a guest gets 401 on every one of them', function () {
    $root = forum_root();
    foreach (['save', 'layer_save', 'shape_save', 'shape_delete', 'source_save', 'layer_delete', 'category_save', 'type_save', 'type_delete', 'language_save', 'overlay_save', 'overlay_delete'] as $m) {
        $r = call(visitor($root, 'members', ANONYMOUS, false), $m, []);
        same(401, status($r), "$m guest");
        same('login required', err($r), "$m guest text");
    }
});

test('administrator-only routes: a member gets 403 even when editors = members', function () {
    $root = forum_root();
    foreach (['layer_delete', 'category_save', 'type_save', 'type_delete', 'language_save', 'overlay_save', 'overlay_delete'] as $m) {
        same(403, status(call(visitor($root, 'members', 5, false), $m, [])), "$m member");
        same(415, status(call(visitor($root, 'members', 2, true, 'text/plain'), $m, [])), "$m admin, form post");
    }
});

test('editor routes: with editors = admins a member gets 403, an administrator is let in', function () {
    $root = forum_root();
    foreach (['save', 'layer_save', 'shape_save', 'shape_delete', 'source_save'] as $m) {
        $r = call(visitor($root, 'admins', 5, false), $m, []);
        same(403, status($r), "$m member");
        same('only administrators can edit the map', err($r), "$m text");
        same(415, status(call(visitor($root, 'admins', 2, true, 'text/plain'), $m, [])), "$m admin, form post");
    }
});

test('write routes: a body that is not a JSON object is 400 "bad request" on every route that reads one', function () {
    $root = forum_root();
    foreach (['save', 'layer_save', 'shape_save', 'shape_delete', 'layer_delete', 'source_save', 'category_save', 'type_save', 'type_delete', 'language_save', 'overlay_save'] as $m) {
        foreach (['garbage', '"text"', '12', ''] as $body) {
            $r = call(visitor($root, 'members', 2, true), $m, $body);
            same(400, status($r), "$m body " . json_encode($body));
            same('bad request', err($r), "$m text");
        }
    }
});

test('overlay_delete: a body without a real id is 400 "bad id", nothing is deleted', function () {
    $root = forum_root();
    foreach (['garbage', '{}', '{"id":"../etc"}'] as $body) {
        $r = call(visitor($root, 'members', 2, true), 'overlay_delete', $body);
        same(400, status($r), $body);
        same('bad id', err($r), $body);
    }
});

// ---- the net: a failure that is not a validation error is 500 with its message, never a PHP page ----
test('save and the overlay routes: an unexpected failure is 500 "server error: ..." (a validation error stays 400)', function () use ($PLACE) {
    $root = forum_root();
    // the lock file of the store cannot be opened (a directory stands in its place): the visitor did nothing wrong, the server cannot work
    $lock = $root . 'store/ahm_map/.lock';
    @unlink($lock);
    mkdir($lock);
    set_error_handler(function () {
        return true; // the PHP warning of the failed fopen is the point of the test, not noise
    });
    $r = call(visitor($root, 'members', 2, true), 'save', $PLACE);
    same(500, status($r), 'save');
    ok(strpos(err($r), 'server error: ') === 0, 'save text: ' . err($r));
    $r = call(visitor($root, 'members', 2, true), 'overlay_save', ov());
    same(500, status($r), 'overlay_save');
    ok(strpos(err($r), 'server error: ') === 0, 'overlay text: ' . err($r));
    restore_error_handler();
    rmdir($lock);
    same(200, status(call(visitor($root, 'members', 2, true), 'save', $PLACE)), 'and it works again once the lock can be opened');
    same(400, status(call(visitor(forum_root(), 'members', 2, true), 'overlay_save', ['title' => ' '])), 'a validation error is 400');
});

// ---- the image of an overlay ----
test('overlay_upload: guest 401, member 403, a non-image content type 415, a bad id 400, an image 200', function () {
    $root = forum_root();
    $s = new store($root . 'store/ahm_map/');
    $id = $s->save_overlay(ov());
    $up = function ($v, $bytes, $oid) {
        $v->body = $bytes;
        return $v->overlay_upload($oid);
    };
    same(401, status($up(visitor($root, 'members', ANONYMOUS, false, 'image/png'), PNG, $id)));
    same(403, status($up(visitor($root, 'members', 5, false, 'image/png'), PNG, $id)));
    $r = $up(visitor($root, 'members', 2, true, 'application/json'), PNG, $id);
    same(415, status($r));
    same('image required', err($r));
    same(400, status($up(visitor($root, 'members', 2, true, 'image/png'), PNG, 'not-an-id')), 'bad id');
    same(400, status($up(visitor($root, 'members', 2, true, 'image/png'), '', $id)), 'empty image');
    $r = $up(visitor($root, 'members', 2, true, 'image/png'), PNG, $id);
    same(200, status($r));
    same("$id.png", json_decode($r->content, true)['file']);
});

test('overlay_image: 404 when unknown, 200 with an ETag and the type, 304 when the ETag is the same, 200 again once the image changed', function () {
    $root = forum_root();
    $s = new store($root . 'store/ahm_map/');
    same(404, cached_visitor($root, '')->overlay_image('11111111-1111-4111-8111-111111111111')->status, 'unknown id');
    $id = $s->save_overlay(ov());
    $s->save_overlay_image($id, PNG);
    $r = cached_visitor($root, '')->overlay_image($id);
    same(200, $r->status);
    same('image/png', $r->headers['Content-Type']);
    same(PNG, $r->content);
    $etag = $r->headers['ETag'];
    ok(preg_match('/^"[0-9a-f]{32}"$/', $etag), 'a quoted md5');
    $r = cached_visitor($root, $etag)->overlay_image($id);
    same(304, $r->status);
    same('', $r->content);
    same($etag, $r->headers['ETag']);
    same(200, cached_visitor($root, '"0000"')->overlay_image($id)->status, 'another ETag is a full answer');
    $s->save_overlay_image($id, PNG . "\x00");
    same(200, cached_visitor($root, $etag)->overlay_image($id)->status, 'a changed image is sent again');
});

// ---- the data routes ----
test('data: places answer 200 with an ETag, 304 for the same ETag, 404 for a name that is not served, the lists answer JSON', function () {
    $root = forum_root();
    $r = cached_visitor($root, '')->data('places');
    same(200, $r->status);
    same('application/geo+json; charset=utf-8', $r->headers['Content-Type']);
    $etag = $r->headers['ETag'];
    $r2 = cached_visitor($root, $etag)->data('places');
    same(304, $r2->status);
    same('', $r2->content);
    same(404, cached_visitor($root, '')->data('secrets')->status, 'a name outside the list');
    same(404, cached_visitor($root, '')->data('../config')->status, 'no path walking');
    foreach (['overlays', 'languages', 'layers', 'layer-notes-index', 'categories', 'shapes', 'types', 'sources'] as $list) {
        $r = cached_visitor($root, '')->data($list);
        same(200, $r->status, $list);
        ok(is_array(json_decode($r->content, true)), "$list is JSON");
        same('private, no-cache', $r->headers['Cache-Control'], "$list is never kept by a shared cache");
    }
});

test('note: a bad place or note id is 400, a well-formed one that is not stored is 404', function () {
    $root = forum_root();
    $c = cached_visitor($root, '');
    same(400, $c->note('..', 'x')->status);
    same(400, $c->note('11111111-1111-4111-8111-111111111111', '../x')->status);
    same(404, $c->note('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')->status);
});

// ---- borders and routes through the controller: the answer the browser reads ----
test('shape_save and shape_delete: a member saves a border ({ok, id}), a bad one is 400 with the text, delete answers {ok}, a second delete is 400', function () {
    $root = forum_root();
    $v = visitor($root, 'members', 5, false);
    $r = call($v, 'shape_save', guard_shape());
    same(200, status($r));
    $j = json_decode($r->content, true);
    same(true, $j['ok']);
    ok(preg_match('/^[0-9a-f-]{36}$/', $j['id']), 'the id of the new border');
    $r = call($v, 'shape_save', guard_shape(['color' => 'red']));
    same(400, status($r));
    same('the colour must look like #aa3344', err($r));
    $r = call($v, 'shape_delete', ['id' => $j['id']]);
    same(200, status($r));
    same(['ok' => true], json_decode($r->content, true));
    $r = call($v, 'shape_delete', ['id' => $j['id']]);
    same(400, status($r));
    same('unknown border', err($r));
});
