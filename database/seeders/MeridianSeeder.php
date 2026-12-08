<?php

namespace Database\Seeders;

use App\Models\Certification;
use App\Models\Customer;
use App\Models\CustomerContact;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\KnowledgeArticle;
use App\Models\Lab;
use App\Models\LabPrice;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectTask;
use App\Models\Quotation;
use App\Models\Standard;
use App\Models\TestOrder;
use App\Models\User;
use App\Services\Ledger;
use App\Support\ActivityLogger;
use App\Support\AmountInWords;
use App\Support\Catalog;
use App\Support\DriveLibrary;
use App\Support\IndianGst;
use App\Support\QuoteMath;
use App\Support\Sequences;
use App\Support\ServiceDocuments;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class MeridianSeeder extends Seeder
{
    public function run(): void
    {
        $users = $this->users();
        $labs = $this->labs();
        $standards = $this->standards();
        $this->prices($labs, $standards);
        $customers = $this->customers($users);
        $projects = $this->projects($users, $customers);
        $this->leads($users, $customers);
        $this->tests($users, $customers, $projects, $labs, $standards);
        $this->certifications($users, $customers, $projects);
        $quotes = $this->quotations($users, $customers, $projects, $labs, $standards);
        $this->invoices($quotes);
        $this->knowledge($users['meera']);
        $this->fileLetterhead($quotes[0] ?? null, $users['meera']);
        $this->command?->call('meridian:import-library');
    }

    /**
     * @return array<string, User>
     */
    private function users(): array
    {
        $rows = [
            ['meera', 'Nikhil Tiwari', 'nikhil@instacertify.com', 'director', 'Director', '40', '#225175'],
            ['arjun', 'Arjun Mehta', 'arjun.mehta@meridian.test', 'manager', 'Engagement manager', '40', '#ef6a24'],
            ['kavya', 'Kavya Iyer', 'kavya.iyer@meridian.test', 'consultant', 'Certification consultant', '36', '#1c76a3'],
            ['rohan', 'Rohan Das', 'rohan.das@meridian.test', 'finance', 'Collections', '40', '#128c4b'],
            ['nisha', 'Nisha Rao', 'nisha.rao@meridian.test', 'lab_coordinator', 'Lab coordinator', '40', '#1b415e'],
            ['dev', 'Dev Kapoor', 'dev.kapoor@meridian.test', 'consultant', 'Project lead', '32', '#3e94bf'],
        ];

        $users = [];
        $manager = null;
        $reports = [];

        foreach ($rows as [$key, $name, $email, $role, $title, $hours, $accent]) {
            $user = User::factory()->create([
                'name' => $name,
                'email' => $email,
                'role' => $role,
                'title' => $title,
                'phone' => '+91 98'.str_pad((string) (10000000 + strlen($name)), 8, '0', STR_PAD_LEFT),
                'capacity_hours' => (int) $hours,
                'accent' => $accent,
                'email_verified_at' => now(),
            ]);
            $users[$key] = $user;

            if ($key === 'arjun') {
                $manager = $user;
            }

            if (in_array($key, ['kavya', 'nisha', 'dev'], true)) {
                $reports[] = $user;
            }
        }

        if ($manager instanceof User) {
            foreach ($reports as $report) {
                $report->update(['manager_id' => $manager->id]);
            }
        }

        return $users;
    }

    /**
     * @return array<string, Lab>
     */
    private function labs(): array
    {
        $rows = [
            ['BTH', 'Bharat Test House', 'Gurugram', 'TC-4821', 'Safety and EMC for IT and appliances', 'Anil Khanna'],
            ['DAL', 'Deccan Assay Labs', 'Hyderabad', 'TC-7730', 'RoHS, polymer identification, chemical', 'Farah Qureshi'],
            ['WRF', 'Westcoast RF Range', 'Navi Mumbai', 'TC-6104', 'Radio, ETA and wireless ranges', 'Joseph Dsouza'],
            ['HRL', 'Himalaya Reliability', 'Mohali', 'TC-2290', 'Safety, LED and endurance', 'Harpreet Singh'],
            ['CEM', 'Coastal EMC Chamber', 'Chennai', 'TC-5518', 'EMC chambers and ESD', 'Lakshmi Narayan'],
            ['IPM', 'Indus Pack & Metrology', 'Ahmedabad', 'TC-9044', 'Packaging, toys and legal metrology checks', 'Rupal Shah'],
            ['OHM', 'Ohm Lab', 'Noida', 'TC-3188', 'Toys, safety and mechanical tests', 'Mehul Ohm'],
        ];

        $labs = [];

        foreach ($rows as [$code, $name, $city, $nabl, $scope, $contact]) {
            $labs[$code] = Lab::query()->create([
                'code' => $code,
                'name' => $name,
                'city' => $city,
                'nabl_number' => $nabl,
                'scope_summary' => $scope,
                'contact_name' => $contact,
                'email' => Str::slug($code).'@labs.test',
                'phone' => '+91 11 4000 21'.substr($nabl, -2),
                'active' => true,
            ]);
        }

        return $labs;
    }

    /**
     * @return array<string, Standard>
     */
    private function standards(): array
    {
        $rows = [
            ['IS 13252-1', 'Information technology equipment safety (IEC 60950-1)', 'Safety', 'BIS'],
            ['IEC 62368-1', 'Audio, video and ICT equipment safety', 'Safety', 'BIS'],
            ['IS 616', 'Audio, video and similar electronic apparatus', 'Safety', 'BIS'],
            ['IS 302-1', 'Safety of household and similar electrical appliances', 'Safety', 'BIS'],
            ['IS 16102-1', 'Self-ballasted LED lamps for general lighting', 'Safety', 'BIS'],
            ['IS 10322-5', 'Luminaires, general purpose fixed', 'Safety', 'BIS'],
            ['IS 16046-2', 'Secondary lithium cells and batteries', 'Safety', 'BIS'],
            ['IS 15885', 'LED modules and controlgear', 'Safety', 'BIS'],
            ['CISPR 32', 'Electromagnetic compatibility of multimedia equipment', 'EMC', 'BIS'],
            ['IEC 61000-4-2', 'Electrostatic discharge immunity', 'EMC', 'Voluntary'],
            ['EN 300 328', 'Wideband 2.4 GHz data transmission equipment', 'RF', 'WPC'],
            ['EN 301 489-1', 'EMC standard for radio equipment', 'RF', 'WPC'],
            ['EN 301 893', '5 GHz RLAN', 'RF', 'WPC'],
            ['IEC 62321', 'Restricted substances screening (RoHS)', 'Chemical', 'BIS'],
            ['IS 9873-1', 'Safety of toys, mechanical and physical', 'Safety', 'BIS'],
            ['LM-NET', 'Net quantity and declaration verification', 'Packaging', 'LMPC'],
            ['EPR-ID', 'Polymer identification for EPR filings', 'Chemical', 'EPR'],
            ['IEC 62133-2', 'Portable sealed secondary lithium cells', 'Safety', 'BIS'],
        ];

        $standards = [];

        foreach ($rows as [$code, $title, $family, $scheme]) {
            $standards[$code] = Standard::query()->create([
                'code' => $code,
                'title' => $title,
                'family' => $family,
                'scheme' => $scheme,
                'summary' => $title.' used on '.$scheme.' files coordinated by Instacertify.',
            ]);
        }

        return $standards;
    }

    /**
     * @param  array<string, Lab>  $labs
     * @param  array<string, Standard>  $standards
     */
    private function prices(array $labs, array $standards): void
    {
        $book = [
            ['IS 13252-1', 'BTH', 48500, 12, 'One sample at rated input'],
            ['IS 13252-1', 'HRL', 52000, 10, 'One sample, priority slot'],
            ['IEC 62368-1', 'BTH', 64000, 15, 'Hazard-based evaluation'],
            ['IEC 62368-1', 'HRL', 61000, 14, 'Includes critical component list review'],
            ['IS 616', 'BTH', 42000, 12, 'One audio or video sample'],
            ['IS 616', 'HRL', 45000, 11, 'One sample'],
            ['IS 302-1', 'BTH', 38000, 14, 'Household appliance, one sample'],
            ['IS 302-1', 'HRL', 36000, 12, 'One sample plus instruction review'],
            ['IS 16102-1', 'HRL', 28000, 10, 'Ten lamps'],
            ['IS 16102-1', 'BTH', 31000, 12, 'Ten lamps'],
            ['IS 10322-5', 'HRL', 46000, 16, 'One luminaire'],
            ['IS 10322-5', 'BTH', 49000, 18, 'One luminaire'],
            ['IS 16046-2', 'BTH', 72000, 20, 'Cells plus pack'],
            ['IS 16046-2', 'HRL', 69000, 18, 'Pack level'],
            ['IS 15885', 'HRL', 33000, 12, 'Controlgear sample'],
            ['IS 15885', 'BTH', 35000, 14, 'Controlgear sample'],
            ['CISPR 32', 'CEM', 55000, 10, 'One worst-case sample'],
            ['CISPR 32', 'BTH', 58000, 12, 'Chamber slot'],
            ['IEC 61000-4-2', 'CEM', 18000, 5, 'ESD only'],
            ['IEC 61000-4-2', 'BTH', 20000, 6, 'ESD only'],
            ['EN 300 328', 'WRF', 85000, 15, '2.4 GHz radio'],
            ['EN 300 328', 'CEM', 92000, 18, 'Radio plus report pack'],
            ['EN 301 489-1', 'WRF', 74000, 14, 'Radio EMC'],
            ['EN 301 489-1', 'CEM', 70000, 12, 'Radio EMC'],
            ['EN 301 893', 'WRF', 96000, 18, '5 GHz RLAN'],
            ['IEC 62321', 'DAL', 24000, 8, 'XRF screen, five materials'],
            ['IEC 62321', 'IPM', 27000, 9, 'XRF screen'],
            ['IS 9873-1', 'OHM', 29000, 15, 'One toy sample'],
            ['IS 9873-1', 'BTH', 31000, 10, 'One toy sample, faster slot'],
            ['IS 9873-1', 'IPM', 32000, 12, 'One toy sample'],
            ['IS 9873-1', 'HRL', 35000, 14, 'One toy sample'],
            ['LM-NET', 'IPM', 8500, 4, 'Three pack sizes'],
            ['EPR-ID', 'DAL', 12000, 6, 'FTIR identification'],
            ['EPR-ID', 'IPM', 14000, 7, 'FTIR identification'],
            ['IEC 62133-2', 'BTH', 68000, 18, 'Portable cells'],
            ['IEC 62133-2', 'HRL', 65000, 16, 'Portable cells'],
        ];

        foreach ($book as [$standard, $lab, $price, $tat, $note]) {
            LabPrice::query()->create([
                'standard_id' => $standards[$standard]->id,
                'lab_id' => $labs[$lab]->id,
                'price' => $price,
                'tat_days' => $tat,
                'sample_note' => $note,
                'accredited' => true,
            ]);
        }
    }

    /**
     * @param  array<string, User>  $users
     * @return array<string, Customer>
     */
    private function customers(array $users): array
    {
        $rows = [
            ['kaveri', 'Kaveri Appliances Private Limited', 'Kaveri', '27AABCK4412P1Z8', 'Home appliances', 'Pune', 'Maharashtra', '411045', 'meera', 'active'],
            ['nila', 'Nila Consumer Goods LLP', 'Nila', '29AADFN8821C1ZX', 'Packaged goods', 'Bengaluru', 'Karnataka', '560048', 'kavya', 'active'],
            ['arun', 'Arun LED Systems Private Limited', 'Arun LED', '09AAECA2291D1Z2', 'Lighting', 'Noida', 'Uttar Pradesh', '201301', 'dev', 'active'],
            ['sable', 'Sable Audio Private Limited', 'Sable', '27AALCS9104Q1Z6', 'Wireless audio', 'Mumbai', 'Maharashtra', '400076', 'arjun', 'active'],
            ['teak', 'Teak & Circuit Private Limited', 'Teak & Circuit', '06AAGCT3310R1Z4', 'Power adapters', 'Gurugram', 'Haryana', '122002', 'kavya', 'onboarding'],
            ['monsoon', 'Monsoon Mobility Private Limited', 'Monsoon', '33AAMCM7741E1Z9', 'Battery packs', 'Chennai', 'Tamil Nadu', '600032', 'nisha', 'active'],
            ['paperkite', 'Paperkite Toys Private Limited', 'Paperkite', '24AABCP2288F1Z1', 'Toys', 'Ahmedabad', 'Gujarat', '380015', 'dev', 'active'],
            ['ghats', 'Ghats Roasters Private Limited', 'Ghats', '32AAGCG1184H1Z7', 'Packaged foods', 'Kochi', 'Kerala', '682037', 'arjun', 'active'],
        ];

        $customers = [];
        $sable = null;

        foreach ($rows as [$key, $legal, $brand, $gstin, $industry, $city, $state, $pin, $owner, $status]) {
            $customer = Customer::query()->create([
                'code' => Sequences::next('CUS', Customer::class, 'code'),
                'legal_name' => $legal,
                'brand_name' => $brand,
                'gstin' => $gstin,
                'industry' => $industry,
                'address_line' => 'Works and registered office',
                'city' => $city,
                'state' => $state,
                'pin' => $pin,
                'website' => 'https://'.Str::slug($brand).'.test',
                'status' => $status,
                'owner_id' => $users[$owner]->id,
                'since' => now()->subMonths(8)->toDateString(),
                'notes' => 'Coordinated testing and certification account.',
            ]);

            CustomerContact::query()->create([
                'customer_id' => $customer->id,
                'name' => $brand.' Quality',
                'role' => 'Quality lead',
                'email' => 'quality@'.Str::slug($brand).'.test',
                'phone' => '+91 98'.random_int(10000000, 99999999),
                'is_primary' => true,
            ]);

            DriveLibrary::seedFolders($customer, $users[$owner]->id);
            DriveLibrary::put(
                $customer,
                'Contracts',
                'Engagement note.txt',
                "Engagement note\n\nInstacertify coordinates testing and certification for {$legal}.\nSamples move only against a written allocation. Reports are filed back to this drive.\n",
                'text/plain',
                $users[$owner]->id,
            );

            ActivityLogger::log($customer->id, 'customer', 'Customer file opened for '.$brand.'.', $customer);
            $customers[$key] = $customer;

            if ($key === 'sable') {
                $sable = $customer;
            }
        }

        if ($sable instanceof Customer) {
            DriveLibrary::put(
                $sable,
                'Artwork & labels',
                'Speaker label notes.txt',
                "Label notes for the Sable portable speaker.\n\nShow model, country of origin, WPC equipment type and the ETA number once granted.\nKeep the artwork PDF in this folder before print.\n",
                'text/plain',
                $users['arjun']->id,
            );
        }

        return $customers;
    }

    /**
     * @param  array<string, User>  $users
     * @param  array<string, Customer>  $customers
     * @return array<string, Project>
     */
    private function projects(array $users, array $customers): array
    {
        $rows = [
            ['kaveri-bis', 'kaveri', 'BIS for mixer grinder family', 'CRS and safety file for the 2026 mixer range.', 'active', 'high', 'on_track', 'meera', -20, 30],
            ['sable-wpc', 'sable', 'WPC ETA for portable speaker', 'Radio file plus safety report for the Sable Mini.', 'active', 'urgent', 'at_risk', 'arjun', -12, 18],
            ['nila-epr', 'nila', 'EPR plastic and e-waste', 'Portal registration and first annual return.', 'review', 'medium', 'on_track', 'kavya', -40, 10],
            ['arun-led', 'arun', 'LED lamp IS 16102', 'Safety and photometry coordination for the bulb line.', 'planned', 'medium', 'on_track', 'dev', 3, 40],
            ['teak-adapter', 'teak', 'Adapter IS 13252', 'Sample build and lab slot for the 65 W adapter.', 'active', 'high', 'on_track', 'kavya', -6, 24],
            ['monsoon-cell', 'monsoon', 'Lithium pack certification', 'IS 16046 pack file with Himalaya Reliability.', 'active', 'high', 'off_track', 'nisha', -15, 12],
        ];

        $projects = [];

        foreach ($rows as [$key, $customer, $name, $summary, $status, $priority, $health, $owner, $start, $target]) {
            $project = Project::query()->create([
                'customer_id' => $customers[$customer]->id,
                'code' => Sequences::next('PRJ', Project::class, 'code'),
                'name' => $name,
                'summary' => $summary,
                'status' => $status,
                'priority' => $priority,
                'health' => $health,
                'owner_id' => $users[$owner]->id,
                'start_date' => now()->addDays($start)->toDateString(),
                'target_date' => now()->addDays($target)->toDateString(),
            ]);

            $tasks = [
                ['Collect critical component list', 'done', 'high', $owner],
                ['Book the partner laboratory', 'doing', 'urgent', 'nisha'],
                ['Chase sample dispatch', 'todo', 'medium', $owner],
                ['File the report on the customer drive', 'todo', 'medium', 'kavya'],
            ];

            foreach ($tasks as $index => [$title, $taskStatus, $taskPriority, $assignee]) {
                ProjectTask::query()->create([
                    'project_id' => $project->id,
                    'title' => $title,
                    'status' => $taskStatus,
                    'priority' => $taskPriority,
                    'assignee_id' => $users[$assignee]->id,
                    'due_date' => now()->addDays(4 + $index)->toDateString(),
                    'sort' => $index,
                ]);
            }

            $projects[$key] = $project;
        }

        return $projects;
    }

    /**
     * @param  array<string, User>  $users
     * @param  array<string, Customer>  $customers
     */
    private function leads(array $users, array $customers): void
    {
        $rows = [
            ['Northwind Chargers', 'Reema Kapoor', 'reema@northwind.test', 'exhibition', 'quoted', 180000, 'kavya', 1, 'Gurugram', 'BIS CRS for USB-C chargers', null],
            ['Lotus Fans', 'Imran Qureshi', 'imran@lotusfans.test', 'referral', 'scoping', 96000, 'dev', -2, 'Indore', 'IS 302 ceiling fan family', null],
            ['Bay Robotics', 'Sara Dsouza', 'sara@bayrobotics.test', 'website', 'qualified', 240000, 'arjun', 4, 'Pune', 'WPC ETA for a 2.4 GHz controller', null],
            ['Kiln Home', 'Aditi Rao', 'aditi@kilnhome.test', 'inbound', 'new', 72000, 'kavya', 6, 'Jaipur', 'LMPC for packaged cookware', null],
            ['Orbit Cells', 'Nikhil Bansal', 'nikhil@orbitcells.test', 'partner', 'scoping', 310000, 'nisha', 0, 'Mohali', 'Lithium cell safety, two labs', null],
            ['Harbour Toys', 'Mehul Shah', 'mehul@harbourtoys.test', 'exhibition', 'new', 54000, 'dev', 8, 'Surat', 'IS 9873 toy safety', null],
            ['Field & Co', 'Leela Nair', 'leela@fieldco.test', 'referral', 'quoted', 88000, 'arjun', -1, 'Kochi', 'EPR plus LMPC for coffee packs', null],
            ['Kaveri Appliances', 'Kaveri Quality', 'quality@kaveri.test', 'referral', 'won', 210000, 'meera', null, 'Pune', 'Existing account, mixer range', 'kaveri'],
            ['Quiet Grid', 'Paul Mathew', 'paul@quietgrid.test', 'website', 'lost', 40000, 'kavya', null, 'Kochi', 'Paused the BIS file', null],
        ];

        foreach ($rows as $row) {
            $follow = $row[7];
            $stage = $row[4];
            $owner = $row[6];
            $customerKey = $row[10];
            $lead = Lead::query()->create([
                'company' => $row[0],
                'contact_name' => $row[1],
                'email' => $row[2],
                'phone' => '+91 98100 22011',
                'source' => $row[3],
                'stage' => $stage,
                'estimated_value' => $row[5],
                'owner_id' => $users[$owner]->id,
                'customer_id' => is_string($customerKey) ? $customers[$customerKey]->id : null,
                'next_follow_up' => is_int($follow) ? now()->addDays($follow)->toDateString() : null,
                'city' => $row[8],
                'product_interest' => $row[9],
                'lost_reason' => $stage === 'lost' ? 'Budget held for next quarter.' : null,
            ]);

            LeadActivity::query()->create([
                'lead_id' => $lead->id,
                'user_id' => $users[$owner]->id,
                'type' => 'note',
                'body' => 'Opened from '.$row[3].'. Interest: '.$row[9].'.',
            ]);
        }
    }

    /**
     * @param  array<string, User>  $users
     * @param  array<string, Customer>  $customers
     * @param  array<string, Project>  $projects
     * @param  array<string, Lab>  $labs
     * @param  array<string, Standard>  $standards
     */
    private function tests(array $users, array $customers, array $projects, array $labs, array $standards): void
    {
        $rows = [
            ['teak', 'teak-adapter', 'IS 13252-1', 'BTH', 'testing', 'TK-65W-01', 'intact', 52000, -2, 8, 'nisha'],
            ['kaveri', 'kaveri-bis', 'IS 302-1', 'HRL', 'at_lab', 'KV-MIX-04', 'intact', 39000, -6, 6, 'nisha'],
            ['sable', 'sable-wpc', 'EN 300 328', 'WRF', 'testing', 'SB-MINI-RF', 'intact', 92000, -4, 3, 'arjun'],
            ['sable', 'sable-wpc', 'IS 616', 'BTH', 'report_draft', 'SB-MINI-SF', 'intact', 45000, -10, -1, 'kavya'],
            ['arun', 'arun-led', 'IS 16102-1', 'HRL', 'sample_due', 'AR-B22-02', 'pending', 28000, null, 14, 'dev'],
            ['monsoon', 'monsoon-cell', 'IS 16046-2', 'HRL', 'testing', 'MN-PK-11', 'intact', 75000, -8, 2, 'nisha'],
            ['monsoon', 'monsoon-cell', 'IEC 62133-2', 'BTH', 'intake', 'MN-CL-02', 'pending', 68000, null, 20, 'nisha'],
            ['paperkite', null, 'IS 9873-1', 'IPM', 'at_lab', 'PK-SET-7', 'intact', 32000, -3, 9, 'dev'],
            ['nila', 'nila-epr', 'EPR-ID', 'DAL', 'issued', 'NL-PP-3', 'intact', 12000, -20, -12, 'kavya'],
            ['ghats', null, 'LM-NET', 'IPM', 'issued', 'GH-250G', 'intact', 8500, -15, -9, 'arjun'],
            ['kaveri', 'kaveri-bis', 'CISPR 32', 'CEM', 'sample_due', 'KV-MIX-EMC', 'pending', 55000, null, 1, 'nisha'],
            ['teak', 'teak-adapter', 'IEC 61000-4-2', 'CEM', 'intake', 'TK-ESD', 'pending', 18000, null, 11, 'kavya'],
        ];

        foreach ($rows as [$customer, $project, $standard, $lab, $status, $sample, $condition, $quoted, $received, $due, $owner]) {
            $book = LabPrice::query()
                ->where('lab_id', $labs[$lab]->id)
                ->where('standard_id', $standards[$standard]->id)
                ->first();

            TestOrder::query()->create([
                'code' => Sequences::next('TST', TestOrder::class, 'code'),
                'customer_id' => $customers[$customer]->id,
                'project_id' => $project ? $projects[$project]->id : null,
                'standard_id' => $standards[$standard]->id,
                'lab_id' => $labs[$lab]->id,
                'status' => $status,
                'sample_code' => $sample,
                'sample_condition' => $condition,
                'quoted_price' => $quoted,
                'lab_cost' => $book instanceof LabPrice ? $book->price : $quoted,
                'received_on' => $received === null ? null : now()->addDays((int) $received)->toDateString(),
                'due_on' => now()->addDays((int) $due)->toDateString(),
                'report_on' => $status === 'issued' ? now()->addDays((int) $due)->toDateString() : null,
                'owner_id' => $users[$owner]->id,
                'notes' => 'Allocated from the price book. Client price may include coordination.',
            ]);
        }
    }

    /**
     * @param  array<string, User>  $users
     * @param  array<string, Customer>  $customers
     * @param  array<string, Project>  $projects
     */
    private function certifications(array $users, array $customers, array $projects): void
    {
        $rows = [
            ['kaveri', 'kaveri-bis', 'BIS', 'CRS', 'Mixer grinder 750 W', 'R-4122088', 'query', 'BIS', -30, null, 400, 'meera', 45000],
            ['sable', 'sable-wpc', 'WPC', 'ETA', 'Sable Mini speaker', 'ETA-26-118', 'application', 'WPC', -10, null, null, 'arjun', 18000],
            ['nila', 'nila-epr', 'EPR', 'Plastic', 'Household cleaning liquids', 'EPR-KA-2291', 'returns', 'CPCB', -200, -40, 180, 'kavya', 25000],
            ['ghats', null, 'LMPC', 'Registration', '250 g coffee packs', 'LM-32-7741', 'grant', 'Legal Metrology', -90, -20, 700, 'arjun', 12000],
            ['arun', 'arun-led', 'BIS', 'Registration', '9 W LED lamp', null, 'documents', 'BIS', null, null, null, 'dev', 30000],
            ['monsoon', 'monsoon-cell', 'BIS', 'CRS', '48 V lithium pack', 'R-990144', 'application', 'BIS', -14, null, null, 'nisha', 60000],
            ['paperkite', null, 'BIS', 'ISI', 'Push-along toy', null, 'documents', 'BIS', null, null, null, 'dev', 22000],
            ['teak', 'teak-adapter', 'BIS', 'CRS', '65 W adapter', null, 'documents', 'BIS', null, null, null, 'kavya', 40000],
        ];

        foreach ($rows as [$customer, $project, $scheme, $subtype, $product, $application, $stage, $authority, $filed, $granted, $expires, $owner, $fee]) {
            $certification = Certification::query()->create([
                'code' => Sequences::next('CER', Certification::class, 'code'),
                'customer_id' => $customers[$customer]->id,
                'project_id' => $project ? $projects[$project]->id : null,
                'scheme' => $scheme,
                'subtype' => $subtype,
                'product' => $product,
                'application_no' => $application,
                'stage' => $stage,
                'authority' => $authority,
                'filed_on' => $filed === null ? null : now()->addDays((int) $filed)->toDateString(),
                'granted_on' => $granted === null ? null : now()->addDays((int) $granted)->toDateString(),
                'expires_on' => $expires === null ? null : now()->addDays((int) $expires)->toDateString(),
                'owner_id' => $users[$owner]->id,
                'fee' => $fee,
                'notes' => 'Working file. Keep the acknowledgement in the customer drive.',
            ]);

            $stages = Catalog::certSchemes()[$scheme]['stages'] ?? [];
            $keys = array_keys($stages);
            $current = array_search($stage, $keys, true);

            foreach ($keys as $index => $key) {
                $certification->steps()->create([
                    'title' => $stages[$key],
                    'stage_key' => $key,
                    'done' => $current !== false && $index < $current,
                    'sort' => $index,
                ]);
            }

            ServiceDocuments::openFor($certification);
        }
    }

    /**
     * @param  array<string, User>  $users
     * @param  array<string, Customer>  $customers
     * @param  array<string, Project>  $projects
     * @param  array<string, Lab>  $labs
     * @param  array<string, Standard>  $standards
     * @return list<Quotation>
     */
    private function quotations(array $users, array $customers, array $projects, array $labs, array $standards): array
    {
        $sets = [
            ['teak', 'teak-adapter', 'kavya', 'sent', -2, 28, 'Safety and ESD for the 65 W adapter', [
                ['IS 13252-1 safety test and coordination', 'IS 13252-1', 'BTH', 1, 52000, 12],
                ['ESD immunity IEC 61000-4-2', 'IEC 61000-4-2', 'CEM', 1, 18000, 5],
                ['Sample logistics and file preparation', null, null, 1, 7500, 0],
            ]],
            ['sable', 'sable-wpc', 'arjun', 'accepted', -20, 10, 'Radio and safety for Sable Mini', [
                ['EN 300 328 radio test', 'EN 300 328', 'WRF', 1, 92000, 15],
                ['IS 616 safety', 'IS 616', 'BTH', 1, 45000, 12],
            ]],
            ['kaveri', 'kaveri-bis', 'meera', 'accepted', -40, -5, 'Mixer grinder safety and EMC', [
                ['IS 302-1 household safety', 'IS 302-1', 'HRL', 1, 39000, 12],
                ['CISPR 32 EMC', 'CISPR 32', 'CEM', 1, 55000, 10],
            ]],
            ['nila', 'nila-epr', 'kavya', 'draft', 0, 30, 'Polymer identification for the EPR file', [
                ['FTIR polymer identification', 'EPR-ID', 'DAL', 3, 12000, 6],
            ]],
        ];

        $quotes = [];

        foreach ($sets as [$customer, $project, $owner, $status, $issued, $valid, $subject, $lines]) {
            $items = [];

            foreach ($lines as [$description, $standard, $lab, $qty, $price, $tat]) {
                $items[] = [
                    'description' => $description,
                    'standard_id' => $standard ? $standards[$standard]->id : null,
                    'lab_id' => $lab ? $labs[$lab]->id : null,
                    'qty' => $qty,
                    'unit_price' => $price,
                    'tat_days' => $tat,
                ];
            }

            $math = QuoteMath::summarize($items, Catalog::taxRate());
            $buyer = $customers[$customer];
            $gst = IndianGst::columns((float) $math['subtotal'], $buyer->state, $buyer->gstin);
            $quotation = Quotation::query()->create([
                'number' => Sequences::next('Q', Quotation::class, 'number', true),
                'customer_id' => $buyer->id,
                'project_id' => $projects[$project]->id,
                'owner_id' => $users[$owner]->id,
                'status' => $status,
                'issue_date' => now()->addDays((int) $issued)->toDateString(),
                'valid_until' => now()->addDays((int) $valid)->toDateString(),
                'subject' => $subject,
                'notes' => 'Rates follow the current partner-lab price book. Client prices include coordination.',
                'terms' => Catalog::terms(),
                'subtotal' => $math['subtotal'],
                'tax_rate' => $math['tax_rate'],
                ...$gst,
            ]);

            foreach ($math['items'] as $index => $item) {
                $quotation->items()->create([
                    'standard_id' => $item['standard_id'],
                    'lab_id' => $item['lab_id'],
                    'description' => $item['description'],
                    'sac' => IndianGst::sac(),
                    'qty' => $item['qty'],
                    'unit_price' => $item['unit_price'],
                    'amount' => $item['amount'],
                    'tat_days' => $item['tat_days'],
                    'sort' => $index,
                ]);
            }

            $quotes[] = $quotation;
        }

        return $quotes;
    }

    /**
     * @param  list<Quotation>  $quotes
     */
    private function invoices(array $quotes): void
    {
        $plans = [
            [1, -50, -20, 1, 'paid', 'NEFT'],
            [2, -18, 4, 0.4, 'partial', 'RTGS'],
            [0, -2, 13, 0, 'issued', null],
        ];

        foreach ($plans as [$index, $issued, $due, $paidRatio, $status, $method]) {
            $quotation = $quotes[$index]->load('items');
            $invoice = Invoice::query()->create([
                'number' => Sequences::next('INV', Invoice::class, 'number', true),
                'customer_id' => $quotation->customer_id,
                'quotation_id' => $quotation->id,
                'status' => 'issued',
                'issue_date' => now()->addDays((int) $issued)->toDateString(),
                'due_date' => now()->addDays((int) $due)->toDateString(),
                'subtotal' => $quotation->subtotal,
                'tax_amount' => $quotation->tax_amount,
                'total' => $quotation->total,
                'place_of_supply' => $quotation->place_of_supply,
                'gst_code' => $quotation->gst_code,
                'supply_kind' => $quotation->supply_kind,
                'cgst_rate' => $quotation->cgst_rate,
                'sgst_rate' => $quotation->sgst_rate,
                'igst_rate' => $quotation->igst_rate,
                'cgst_amount' => $quotation->cgst_amount,
                'sgst_amount' => $quotation->sgst_amount,
                'igst_amount' => $quotation->igst_amount,
                'amount_paid' => 0,
                'notes' => 'Raised from '.$quotation->number.'.',
            ]);

            foreach ($quotation->items as $item) {
                InvoiceItem::query()->create([
                    'invoice_id' => $invoice->id,
                    'description' => $item->description,
                    'sac' => $item->sac,
                    'qty' => $item->qty,
                    'unit_price' => $item->unit_price,
                    'amount' => $item->amount,
                    'sort' => $item->sort,
                ]);
            }

            if ($paidRatio > 0 && is_string($method)) {
                $amount = round((float) $quotation->total * $paidRatio, 2);
                $payment = Payment::query()->create([
                    'invoice_id' => $invoice->id,
                    'customer_id' => $invoice->customer_id,
                    'amount' => $amount,
                    'method' => $method,
                    'reference' => 'UTR'.random_int(100000, 999999),
                    'paid_on' => now()->addDays((int) $issued + 6)->toDateString(),
                    'recorded_by' => $quotation->owner_id,
                ]);
                $invoice->amount_paid = number_format($amount, 2, '.', '');
                Ledger::postReceipt($payment);
            }

            $invoice->status = $status === 'paid' ? 'paid' : ($paidRatio > 0 ? 'partial' : 'issued');
            $invoice->save();
            Ledger::postInvoice($invoice);
        }

        $settledOn = now()->subMonths(3)->startOfMonth()->addDays(4);
        $buyer = $quotes[2]->customer;
        $settledGst = IndianGst::columns(40000, $buyer?->state, $buyer?->gstin);
        $settled = Invoice::query()->create([
            'number' => Sequences::next('INV', Invoice::class, 'number', true),
            'customer_id' => $quotes[2]->customer_id,
            'status' => 'paid',
            'issue_date' => $settledOn->toDateString(),
            'due_date' => $settledOn->copy()->addDays(16)->toDateString(),
            'subtotal' => 40000,
            'amount_paid' => $settledGst['total'],
            'notes' => 'Earlier coordination invoice, settled.',
            ...$settledGst,
        ]);
        $settledPayment = Payment::query()->create([
            'invoice_id' => $settled->id,
            'customer_id' => $settled->customer_id,
            'amount' => $settledGst['total'],
            'method' => 'neft',
            'reference' => 'UTR'.random_int(100000, 999999),
            'paid_on' => $settledOn->copy()->addDays(8)->toDateString(),
            'recorded_by' => $quotes[2]->owner_id,
        ]);
        Ledger::postInvoice($settled);
        Ledger::postReceipt($settledPayment);
    }

    private function knowledge(User $author): void
    {
        $pages = [
            ['How the lab price book works', 'Technical', 'Which laboratory tests which standard, at what price and turnaround.', true, <<<'TXT'
# What the price book is

The price book is the source for every test we place. A row is one standard at one partner laboratory. It carries the NABL scope price, the turnaround in days, and the sample note.

# How to read it

- Filter by scheme when the file is BIS, WPC, EPR or LMPC.
- Open a standard to compare every laboratory that can test it.
- The lowest price is not always the right slot. Check turnaround and the city the sample can reach.

# What to do when a price is missing

Do not invent a rate on a quotation. Add the laboratory and the standard to the price book first, then build the quotation from that row. Client prices may sit above the lab cost. The difference is Instacertify's coordination.
TXT],
            ['Sample intake', 'SOP', 'How a sample moves from the customer to a partner laboratory.', true, <<<'TXT'
# Before the sample moves

Confirm the test order has a customer, a standard and a laboratory that actually holds that standard in the price book.

# On receipt

- Give the sample a code and record the condition: intact, damaged or still pending.
- File the courier receipt in the customer drive, under Test reports.
- Move the order to At lab only after the laboratory confirms the slot.

# Report

When the report is issued, set the report date, file the PDF on the customer drive, and tell the project owner.
TXT],
            ['BIS CRS filing checklist', 'SOP', 'Documents and sequence for a BIS compulsory registration file.', false, <<<'TXT'
# Sequence

The certification board for BIS moves through technical file, application, query, grant and surveillance.

# Keep in the drive

- Critical component list
- Label artwork
- Test reports from the allocated laboratory
- Authorisation letter

# Queries

Answer a BIS query from the certification page and tick the step. Do not leave the report only in email.
TXT],
            ['WPC ETA document set', 'SOP', 'What a wireless product needs before the ETA application.', false, <<<'TXT'
# Radio first

Place EN 300 328, or the right radio standard, with a laboratory in the price book. Westcoast RF Range and Coastal EMC Chamber are the usual slots.

# With the radio report

- RF test report
- Product photograph
- Authorisation
- Equipment type and frequency

The WPC file stays in application until the ETA number is on the certification.
TXT],
            ['Quotation and letterhead', 'Commercial', 'How a running quotation becomes a letterhead PDF.', true, <<<'TXT'
# Build it from the price book

Each line can pick a standard and a laboratory. The rate starts at the book price and can be adjusted for coordination. GST is calculated at 18 percent. The sheet on the right is the running quotation.

# Issue

Save the draft, download the PDF, and file it into the customer drive under Quotations. Raise an invoice only after the customer accepts.

# Words and totals

The letterhead states the amount in words, the bank account and the signatory. Do not send a spreadsheet in place of this PDF.
TXT],
            ['Customer drive', 'Templates', 'Where a customer’s work and documents live.', false, <<<'TXT'
# Folders

Every customer opens with Contracts, Test reports, Certificates, Artwork and labels, Correspondence and Quotations.

# Naming

Use the quotation number, the test code or the certificate code in the file name. The drive is the record. Email is not.

# Who can add

Anyone who can write customers can upload. Locked folders stay. Empty folders you create yourself can be removed.
TXT],
        ];

        foreach ($pages as [$title, $category, $summary, $pinned, $body]) {
            KnowledgeArticle::query()->create([
                'title' => $title,
                'slug' => Str::slug($title),
                'category' => $category,
                'summary' => $summary,
                'body' => $body,
                'author_id' => $author->id,
                'pinned' => $pinned,
            ]);
        }
    }

    private function fileLetterhead(?Quotation $quotation, User $user): void
    {
        if (! $quotation instanceof Quotation) {
            return;
        }

        $quotation->load(['customer', 'items.standard', 'items.lab', 'owner']);

        if (! $quotation->customer instanceof Customer) {
            return;
        }

        $binary = Pdf::loadView('pdf.quotation', [
            'quotation' => $quotation,
            'firm' => config('meridian.firm'),
            'words' => AmountInWords::rupees((float) $quotation->total),
        ])->setPaper('a4')->output();

        DriveLibrary::put(
            $quotation->customer,
            'Quotations',
            $quotation->number.'.pdf',
            $binary,
            'application/pdf',
            $user->id,
        );
    }
}
