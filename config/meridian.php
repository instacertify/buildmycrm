<?php

return [

    'firm' => [
        'legal_name' => 'Instacertify Labs Private Limited',
        'brand' => 'Instacertify',
        'tagline' => 'Testing · Certification · Registrations',
        'address' => [
            'A-34, Sector 63A',
            'Noida, Uttar Pradesh 201301',
            'India',
        ],
        'phone' => '+91 99991 18039',
        'email' => 'contact@instacertify.com',
        'website' => 'www.instacertify.com',
        'gstin' => '',
        'cin' => '',
        'pan' => '',
        'bank' => [
            'name' => '',
            'account' => '',
            'ifsc' => '',
        ],
        'signatory' => 'Nikhil Tiwari',
        'signatory_title' => 'Director',
        'state' => 'Uttar Pradesh',
        'state_code' => '09',
        'sac' => '998346',
        'sac_description' => 'Technical testing and analysis services',
        'tax_rate' => 18,
        'terms' => "1. Prices are in Indian rupees. GST is extra, split as CGST and SGST for a supply inside Uttar Pradesh and as IGST for a supply to any other state.\n2. This quotation is valid until the date stated and covers only the lines listed. It is not a tax invoice.\n3. Testing is placed with the named NABL partner laboratory. Sample freight, if not listed, is billed at actuals.\n4. Fifty percent is payable on acceptance. The balance is due before the report is released. TDS under section 194J, where the customer deducts it, is on the professional fee and not on the GST.\n5. Instacertify coordinates the engagement. Test reports are issued by the partner laboratory.",
    ],

    'currencies' => [
        'INR' => ['label' => 'Indian rupee', 'symbol' => '₹'],
        'USD' => ['label' => 'US dollar', 'symbol' => '$'],
        'EUR' => ['label' => 'Euro', 'symbol' => '€'],
        'GBP' => ['label' => 'Pound sterling', 'symbol' => '£'],
        'AED' => ['label' => 'UAE dirham', 'symbol' => 'AED'],
    ],

    'roles' => [
        'director' => 'Director',
        'manager' => 'Engagement manager',
        'operations_manager' => 'Operations manager',
        'operations_executive' => 'Operations executive',
        'consultant' => 'Consultant',
        'finance' => 'Finance',
        'hr' => 'HR',
        'seo' => 'SEO',
        'lab_coordinator' => 'Lab coordinator',
    ],

    'seo_statuses' => [
        'planned' => 'Planned',
        'doing' => 'Doing',
        'done' => 'Done',
    ],

    'lead_stages' => [
        'new' => 'New',
        'contacted' => 'Contacted',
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
        'renewal' => 'Renewal',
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
        'delivered' => 'Delivered',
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
        'declined' => 'Disapproved',
        'revision' => 'Revision requested',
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
            'documents' => [
                'CRS' => [
                    'GST registration certificate',
                    'Company PAN',
                    'Certificate of incorporation',
                    'Authorised signatory letter',
                    'Trademark certificate or application',
                    'Product specification and user manual',
                    'Marking label artwork',
                    'Product photographs',
                    'Test report from a BIS-recognised laboratory',
                ],
                'ISI' => [
                    'GST certificate',
                    'Company PAN',
                    'Incorporation, partnership deed or MOA',
                    'Factory address and location map',
                    'Factory layout plan',
                    'List of manufacturing machinery',
                    'List of test equipment',
                    'Product drawings',
                    'In-house test records',
                ],
                'Registration' => [
                    'GST registration certificate',
                    'Company PAN',
                    'Business registration',
                    'Authorised Indian representative agreement',
                    'Brand authorisation',
                    'Product photographs',
                    'Marking label artwork',
                    'Test report from a BIS-recognised laboratory',
                ],
                '*' => [
                    'GST registration certificate',
                    'Company PAN',
                    'Business registration',
                    'Authorised signatory letter',
                    'Product photographs',
                ],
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
            'documents' => [
                'ETA' => [
                    'RF test report',
                    'Equipment type and frequency',
                    'Product photographs',
                    'Authorisation letter',
                    'Technical datasheet',
                    'GST registration certificate',
                    'Company registration',
                ],
                '*' => [
                    'RF test report',
                    'Equipment type and frequency',
                    'Product photographs',
                    'Authorisation letter',
                    'Technical datasheet',
                ],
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
            'documents' => [
                'Plastic' => [
                    'GST registration certificate',
                    'Company PAN',
                    'Certificate of incorporation',
                    'Authorised signatory identification',
                    'Brand and product list',
                    'Plastic packaging details',
                    'Sales data for the compliance year',
                ],
                '*' => [
                    'GST registration certificate',
                    'Company PAN',
                    'Certificate of incorporation',
                    'Authorised signatory identification',
                    'Product and brand details',
                ],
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
            'documents' => [
                'Registration' => [
                    'GST registration certificate',
                    'Company PAN',
                    'Business registration',
                    'Label artwork with net quantity and MRP',
                    'Packer and manufacturer address',
                    'Model approval, where the product is a weighing instrument',
                ],
                '*' => [
                    'GST registration certificate',
                    'Label artwork with net quantity and MRP',
                    'Packer and manufacturer address',
                ],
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
