<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\Role;
use App\Models\Tenant;
use App\Models\TenantUser;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
        ])->validate();

        return DB::transaction(function () use ($input) {
            $user = User::create([
                'name' => $input['name'],
                'email' => $input['email'],
                'password' => $input['password'],
            ]);

            $slug = Str::slug($input['name']);
            $originalSlug = $slug;
            $counter = 1;
            while (Tenant::query()->where('slug', $slug)->exists()) {
                $slug = $originalSlug.'-'.$counter++;
            }

            $tenant = Tenant::create([
                'name' => $input['name'].'\'s Store',
                'slug' => $slug,
                'email' => $input['email'],
                'currency' => 'NGN',
                'timezone' => 'Africa/Lagos',
                'locale' => 'en',
                'plan' => 'basic',
                'trial_ends_at' => now()->addDays(14),
                'is_active' => true,
            ]);

            $role = Role::query()->where('name', 'tenant_owner')->first();

            TenantUser::create([
                'tenant_id' => $tenant->id,
                'user_id' => $user->id,
                'role_id' => $role?->id,
                'is_owner' => true,
                'is_active' => true,
                'joined_at' => now(),
            ]);

            return $user;
        });
    }
}
