<?php
namespace ahm\map\tests;

/**
 * The refusals of service/store.php that no other test reaches: the texts are what the editor reads in the red message,
 * and every refusal must leave the stored data as it was. Plus the paths the storage change (T-113, T-114) has to keep:
 * the four geometry kinds, the rounding, the archive of a deleted note, a deleted border leaving its layers.
 */

function guard_shape($extra = [])
{
    return $extra + [
        'names' => [['lang' => 'en', 'name' => 'Guarded']], 'type' => 'kingdom', 'color' => '#336699', 'opacity' => 0.5, 'label' => false,
        'source' => '', 'date_from' => null, 'date_to' => null,
        'geometry' => ['type' => 'Polygon', 'coordinates' => [[[44.0, 40.0], [44.5, 40.0], [44.5, 40.5], [44.0, 40.0]]]]
    ];
}

function guard_route($extra = [])
{
    return guard_shape($extra + ['type' => 'trade', 'geometry' => ['type' => 'LineString', 'coordinates' => [[44.0, 40.0], [44.5, 40.5]]]]);
}

/** the bytes of every data file: a refused save must not change any of them */
function guard_snapshot($dir)
{
    $h = [];
    foreach (new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS)) as $f) {
        if ($f->isFile() && substr($f->getFilename(), 0, 1) !== '.') {
            $h[substr($f->getPathname(), strlen($dir))] = md5_file($f->getPathname());
        }
    }
    ksort($h);
    return $h;
}

function guard_refused($s, $dir, $regex, callable $fn, $msg = '')
{
    $before = guard_snapshot($dir);
    throws($regex, $fn, $msg);
    same($before, guard_snapshot($dir), "$msg: the refusal changed nothing on disk");
}

test('layer descriptions: an unknown language, a language twice and a text over the limit are refused; an empty text is skipped', function () {
    $s = fresh_store($dir);
    $L = function ($desc) {
        return ['layer' => ['names' => [['lang' => 'en', 'name' => 'Described']], 'descriptions' => $desc]];
    };
    guard_refused($s, $dir, '/language "xx" is not in the list/', function () use ($s, $L) {
        $s->layer_save($L([['lang' => 'xx', 'text' => 'a']]));
    }, 'unknown language');
    guard_refused($s, $dir, '/one description per language \("en" appears twice\)/', function () use ($s, $L) {
        $s->layer_save($L([['lang' => 'en', 'text' => 'a'], ['lang' => 'en', 'text' => 'b']]));
    }, 'language twice');
    guard_refused($s, $dir, '/at most 5000 characters/', function () use ($s, $L) {
        $s->layer_save($L([['lang' => 'en', 'text' => str_repeat('x', 5001)]]));
    }, 'too long');
    $id = $s->layer_save($L([['lang' => 'en', 'text' => str_repeat('x', 5000)], ['lang' => 'ru', 'text' => '  ']]))['id'];
    $l = layer_of($s, $id);
    same(1, count($l['descriptions']), 'exactly 5000 characters is allowed; the blank Russian text is dropped');
});

test('layer notes: a note must be an object; deleting one through layer_save archives its file and drops it from the index; again is "unknown note"', function () {
    $s = fresh_store($dir);
    $id = $s->layer_save(['layer' => ['names' => [['lang' => 'en', 'name' => 'Noted']]]])['id'];
    guard_refused($s, $dir, '/a note is required/', function () use ($s, $id) {
        $s->layer_save(['layer_note' => ['layer_id' => $id, 'note' => 'just text']]);
    }, 'note is a string');
    guard_refused($s, $dir, '/unknown layer or border/', function () use ($s) {
        $s->layer_save(['layer_note' => ['layer_id' => '11111111-1111-4111-8111-111111111111', 'note' => ['lang' => 'en', 'title' => 'T', 'text' => 'x']]]);
    }, 'unknown owner');
    $nid = $s->layer_save(['layer_note' => ['layer_id' => $id, 'note' => ['lang' => 'en', 'title' => 'T', 'text' => 'body']]])['id'];
    ok(is_file("$dir/layer-notes/$id/$nid.md"), 'stored');
    same($nid, $s->layer_save(['layer_note_delete' => ['layer_id' => $id, 'id' => $nid]])['id']);
    ok(!is_file("$dir/layer-notes/$id/$nid.md"), 'removed from the layer');
    same(1, count(glob("$dir/archive/layer-note-$id-$nid*.md")), 'a copy is archived, not lost');
    $idx = json_encode($s->layer_notes_index());
    ok(strpos($idx, $nid) === false, 'gone from the index');
    guard_refused($s, $dir, '/unknown note/', function () use ($s, $id, $nid) {
        $s->layer_save(['layer_note_delete' => ['layer_id' => $id, 'id' => $nid]]);
    }, 'second delete');
});

test('geometry: a wrong or missing geometry is refused; the four kinds are stored with 6 decimals; empty and oversized ones are refused', function () {
    $s = fresh_store($dir);
    foreach ([null, 'x', ['type' => 'Point', 'coordinates' => [44, 40]], ['type' => 'Polygon'], ['type' => 'Polygon', 'coordinates' => 'x']] as $i => $g) {
        guard_refused($s, $dir, '/needs a Polygon, MultiPolygon, LineString or MultiLineString/', function () use ($s, $g) {
            $s->save_shape(guard_shape(['geometry' => $g]));
        }, "geometry #$i");
    }
    guard_refused($s, $dir, '/geometry is empty/', function () use ($s) {
        $s->save_shape(guard_shape(['geometry' => ['type' => 'MultiPolygon', 'coordinates' => []]]));
    }, 'empty multi');
    $big = [];
    for ($i = 0; $i <= 20000; $i++) {
        $big[] = [44 + $i / 1e5, 40 + $i / 1e5];
    }
    guard_refused($s, $dir, '/at most 20000 points \(it has 20001\)/', function () use ($s, $big) {
        $s->save_shape(guard_route(['geometry' => ['type' => 'LineString', 'coordinates' => $big]]));
    }, 'too many points');
    $s->save_shape(guard_route(['geometry' => ['type' => 'LineString', 'coordinates' => array_slice($big, 0, 20000)]]));
    ok(true, 'exactly 20000 points is allowed');

    $ring = [[44.123456789, 40.987654321], [44.5, 40.0], [44.5, 40.5], [44.123456789, 40.987654321]];
    $kinds = [
        'MultiPolygon' => guard_shape(['geometry' => ['type' => 'MultiPolygon', 'coordinates' => [[$ring], [$ring]]]]),
        'MultiLineString' => guard_route(['geometry' => ['type' => 'MultiLineString', 'coordinates' => [[[44.123456789, 40.1], [45, 41]], [[46, 42], [47, 43]]]]])
    ];
    foreach ($kinds as $type => $body) {
        $id = $s->save_shape($body);
        $f = array_values(array_filter($s->shapes()['features'], function ($f) use ($id) {
            return $f['properties']['id'] === $id;
        }))[0];
        same($type, $f['geometry']['type']);
        same(2, count($f['geometry']['coordinates']), "$type keeps both parts");
        $first = $type === 'MultiPolygon' ? $f['geometry']['coordinates'][0][0][0] : $f['geometry']['coordinates'][0][0];
        same(44.123457, $first[0], "$type rounds to 6 decimals (about 10 cm)");
    }
});

test('shape fields: a bad colour, an unknown place or too many stops among the route stops, an unknown id are refused; good stops are kept in order', function () {
    $s = fresh_store($dir);
    $P = place_ids($dir);
    foreach (['red', '#12345', '#gggggg', 123, null] as $c) {
        guard_refused($s, $dir, '/the colour must look like #aa3344/', function () use ($s, $c) {
            $s->save_shape(guard_shape(['color' => $c]));
        }, 'colour ' . json_encode($c));
    }
    guard_refused($s, $dir, '/unknown place among the route stops/', function () use ($s, $P) {
        $s->save_shape(guard_route(['stops' => [$P[0], '11111111-1111-4111-8111-111111111111']]));
    }, 'unknown stop');
    guard_refused($s, $dir, '/unknown place among the route stops/', function () use ($s, $P) {
        $s->save_shape(guard_route(['stops' => array_fill(0, 61, $P[0])]));
    }, '61 stops');
    guard_refused($s, $dir, '/unknown place among the route stops/', function () use ($s) {
        $s->save_shape(guard_route(['stops' => 'x']));
    }, 'stops is not a list');
    guard_refused($s, $dir, '/unknown border/', function () use ($s) {
        $s->save_shape(guard_shape(['id' => '11111111-1111-4111-8111-111111111111']));
    }, 'update of an id that does not exist');
    $id = $s->save_shape(guard_route(['stops' => [$P[1], $P[0], $P[2]]]));
    $f = array_values(array_filter($s->shapes()['features'], function ($f) use ($id) {
        return $f['properties']['id'] === $id;
    }))[0];
    same([$P[1], $P[0], $P[2]], $f['properties']['stops'], 'the order of the stops is the order of the route');
});

test('delete_shape: the border leaves the layers it was in, the other members stay, the layer is stamped as changed', function () {
    $s = fresh_store($dir);
    $P = place_ids($dir);
    $lid = $s->layer_save(['layer' => ['names' => [['lang' => 'en', 'name' => 'Mixed']]]])['id'];
    $sid = $s->save_shape(guard_shape());
    $s->layer_save(['layer_members' => ['id' => $lid, 'add' => [$P[0]], 'add_shapes' => [$sid]]]);
    same(2, count(layer_of($s, $lid)['members']), 'a place and a border');
    $before = layer_of($s, $lid)['updated'];
    $s->delete_shape($sid);
    $m = layer_of($s, $lid)['members'];
    same(1, count($m), 'only the place is left');
    same($P[0], $m[0]['place'] ?? null, 'it is the place');
    ok(layer_of($s, $lid)['updated'] >= $before, 'stamped');
    $kept = array_filter(glob("$dir/archive/shapes-*.geojson"), function ($f) use ($sid) {
        return strpos(file_get_contents($f), $sid) !== false;
    });
    ok(count($kept) >= 1, 'the file as it was before the delete is archived, with the border in it');
});
