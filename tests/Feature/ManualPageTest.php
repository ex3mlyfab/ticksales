<?php

use Inertia\Testing\AssertableInertia as Assert;

test('the manual route renders the tenant user manual', function () {
    $response = $this->get(route('manual.show'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('manual')
    );
});
