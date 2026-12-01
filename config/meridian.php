<?php

return [

    'firm' => [
        'legal_name' => 'Meridian Compliance Private Limited',
        'brand' => 'Meridian',
        'tagline' => 'Testing coordination · Certification · Customer operations',
        'address' => [
            '14th Floor, One Horizon Center',
            'Golf Course Road, Gurugram 122002',
            'Haryana, India',
        ],
        'phone' => '+91 124 456 2100',
        'email' => 'desk@meridian.test',
        'website' => 'www.meridian.test',
        'gstin' => '06AARCM4821Q1ZV',
        'cin' => 'U74999HR2021PTC098441',
        'pan' => 'AARCM4821Q',
        'bank' => [
            'name' => 'HDFC Bank, Cyber City, Gurugram',
            'account' => '50200088421933',
            'ifsc' => 'HDFC0000485',
        ],
        'signatory' => 'Meera Shah',
        'signatory_title' => 'Director',
        'tax_rate' => 18,
        'terms' => "1. Prices are in Indian rupees. GST is extra at the rate shown.\n2. This quotation is valid until the date stated and covers only the lines listed.\n3. Testing is placed with the named NABL partner laboratory. Sample freight, if not listed, is billed at actuals.\n4. Fifty percent is payable on acceptance. The balance is due before the report is released.\n5. Meridian Compliance coordinates the engagement. Test reports are issued by the partner laboratory.",
    ],

    'roles' => [
        'director' => 'Director',
        'manager' => 'Engagement manager',
        'consultant' => 'Consultant',
        'finance' => 'Finance',
        'lab_coordinator' => 'Lab coordinator',
    ],

    'lead_stages' => [
        'new' => 'New',
        'qualified' => 'Qualified',
        'scoping' => 'Scoping',
        'quoted' => 'Quoted',
        'won' => 'Won',
        'lost' => 'Lost',
    ],

    'lead_sources' => [
        'referral' => 'Referral',
        'website' => 'Website',
        'exhibition' => 'Exhibition',
        'inbound' => 'Inbound',
        'partner' => 'Partner lab',
    ],

    'customer_statuses' => [
        'onboarding' => 'Onboarding',
        'active' => 'Active',
        'dormant' => 'Dormant',
    ],

    'project_statuses' => [
        'backlog' => 'Backlog',
        'initiated' => 'Project initiated',
        'documents' => 'Documents pending',
        'planned' => 'Planned',
        'active' => 'In progress',
        'sample' => 'Sample awaited',
        'testing' => 'Testing',
        'review' => 'Under review',
        'report' => 'Report pending',
        'done' => 'Completed',
        'hold' => 'On hold',
        'cancelled' => 'Cancelled',
    ],

    'task_statuses' => [
        'todo' => 'Todo',
        'doing' => 'Doing',
        'done' => 'Done',
    ],

    'priorities' => [
        'urgent' => 'Urgent',
        'high' => 'High',
        'medium' => 'Medium',
        'low' => 'Low',
    ],

    'health' => [
        'on_track' => 'On track',
        'at_risk' => 'At risk',
        'off_track' => 'Off track',
    ],

    'test_statuses' => [
        'intake' => 'Intake',
        'sample_due' => 'Sample due',
        'at_lab' => 'At lab',
        'testing' => 'Testing',
        'report_draft' => 'Report draft',
        'issued' => 'Report issued',
        'closed' => 'Closed',
    ],

    'sample_conditions' => [
        'pending' => 'Pending',
        'intact' => 'Intact',
        'damaged' => 'Damaged',
    ],

    'sample_statuses' => [
        'awaited' => 'Awaited',
        'received' => 'Received',
        'in_transit' => 'In transit',
        'at_office' => 'At office',
        'at_lab' => 'At laboratory',
        'reported' => 'Report in',
        'discarded' => 'Discarded',
    ],

    'document_statuses' => [
        'draft' => 'Draft',
        'sent' => 'Sent',
        'partial' => 'Partly received',
        'review' => 'Under review',
        'complete' => 'Complete',
    ],

    'quote_statuses' => [
        'draft' => 'Draft',
        'sent' => 'Sent',
        'accepted' => 'Accepted',
        'declined' => 'Declined',
        'expired' => 'Expired',
    ],

    'invoice_statuses' => [
        'draft' => 'Draft',
        'issued' => 'Issued',
        'partial' => 'Partial',
        'paid' => 'Paid',
        'overdue' => 'Overdue',
        'void' => 'Void',
    ],

    'payment_methods' => [
        'neft' => 'NEFT',
        'rtgs' => 'RTGS',
        'upi' => 'UPI',
        'cheque' => 'Cheque',
    ],

    'cert_schemes' => [
        'BIS' => [
            'label' => 'BIS',
            'stages' => [
                'documents' => 'Technical file',
                'application' => 'Application filed',
                'query' => 'Query',
                'grant' => 'Granted',
                'surveillance' => 'Surveillance',
            ],
        ],
        'WPC' => [
            'label' => 'WPC',
            'stages' => [
                'documents' => 'Dossier',
                'application' => 'ETA application',
                'query' => 'Query',
                'grant' => 'ETA granted',
            ],
        ],
        'EPR' => [
            'label' => 'EPR',
            'stages' => [
                'documents' => 'Documents',
                'portal' => 'Portal filing',
                'query' => 'Query',
                'grant' => 'Registration',
                'returns' => 'Annual return',
            ],
        ],
        'LMPC' => [
            'label' => 'LMPC',
            'stages' => [
                'documents' => 'Label and pack',
                'application' => 'Application',
                'query' => 'Query',
                'grant' => 'Registration',
            ],
        ],
    ],

    'drive_folders' => [
        'Contracts',
        'Test reports',
        'Certificates',
        'Artwork & labels',
        'Correspondence',
        'Quotations',
    ],

    'knowledge_categories' => ['SOP', 'Technical', 'Commercial', 'Templates'],

];
