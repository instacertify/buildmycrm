<?php

namespace App\Support;

use App\Models\LeadOption;

class LeadLists
{
    /**
     * @return list<string>
     */
    public static function kinds(): array
    {
        return ['source', 'city', 'country', 'service'];
    }

    public static function seed(): void
    {
        foreach (['city' => self::cities(), 'country' => self::countries(), 'service' => self::services()] as $kind => $names) {
            foreach ($names as $name) {
                LeadOption::query()->firstOrCreate([
                    'kind' => $kind,
                    'name' => $name,
                ]);
            }
        }
    }

    public static function has(string $kind, string $name): bool
    {
        return LeadOption::query()->where('kind', $kind)->where('name', $name)->exists();
    }

    public static function allowsSource(string $value): bool
    {
        $sources = config('meridian.lead_sources');

        if (is_array($sources) && array_key_exists($value, $sources)) {
            return true;
        }

        return self::has('source', $value);
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function sources(): array
    {
        $options = [];
        $seen = [];
        $sources = config('meridian.lead_sources');

        if (is_array($sources)) {
            foreach ($sources as $value => $label) {
                if (! is_string($value) || ! is_string($label)) {
                    continue;
                }

                $options[] = ['value' => $value, 'label' => $label];
                $seen[strtolower($value)] = true;
                $seen[strtolower($label)] = true;
            }
        }

        foreach (self::names('source') as $name) {
            if (isset($seen[strtolower($name)])) {
                continue;
            }

            $options[] = ['value' => $name, 'label' => $name];
        }

        return $options;
    }

    /**
     * @return list<string>
     */
    public static function names(string $kind): array
    {
        $names = [];

        foreach (LeadOption::query()->where('kind', $kind)->orderBy('name')->pluck('name') as $name) {
            if (is_string($name) && $name !== '') {
                $names[] = $name;
            }
        }

        return $names;
    }

    /**
     * @return list<string>
     */
    public static function cities(): array
    {
        return [
            'Agartala', 'Agra', 'Ahmedabad', 'Aizawl', 'Ajmer', 'Aligarh', 'Allahabad', 'Ambala', 'Amravati', 'Amritsar',
            'Anand', 'Anantapur', 'Asansol', 'Aurangabad', 'Bareilly', 'Belagavi', 'Bengaluru', 'Bhavnagar', 'Bhilai', 'Bhiwandi',
            'Bhopal', 'Bhubaneswar', 'Bikaner', 'Bilaspur', 'Bokaro', 'Chandigarh', 'Chennai', 'Coimbatore', 'Cuttack', 'Daman',
            'Davangere', 'Dehradun', 'Delhi', 'Dhanbad', 'Dharamshala', 'Durg', 'Durgapur', 'Faridabad', 'Gandhinagar', 'Gangtok',
            'Ghaziabad', 'Gorakhpur', 'Greater Noida', 'Gurugram', 'Guwahati', 'Gwalior', 'Haridwar', 'Hisar', 'Howrah', 'Hubli',
            'Hyderabad', 'Imphal', 'Indore', 'Itanagar', 'Jabalpur', 'Jaipur', 'Jalandhar', 'Jammu', 'Jamnagar', 'Jamshedpur',
            'Jodhpur', 'Kakinada', 'Kanpur', 'Karimnagar', 'Karnal', 'Kochi', 'Kohima', 'Kolhapur', 'Kolkata', 'Kota',
            'Kozhikode', 'Leh', 'Lucknow', 'Ludhiana', 'Madurai', 'Mangaluru', 'Meerut', 'Moradabad', 'Mumbai', 'Mysuru',
            'Nagpur', 'Nashik', 'Navi Mumbai', 'Nellore', 'New Delhi', 'Nizamabad', 'Noida', 'Panaji', 'Panipat', 'Patna',
            'Port Blair', 'Prayagraj', 'Puducherry', 'Pune', 'Raipur', 'Rajahmundry', 'Rajkot', 'Ranchi', 'Rohtak', 'Rourkela',
            'Sagar', 'Saharanpur', 'Salem', 'Shillong', 'Shimla', 'Siliguri', 'Silvassa', 'Solapur', 'Sonipat', 'Srinagar',
            'Surat', 'Thane', 'Thiruvananthapuram', 'Tiruchirappalli', 'Tirupati', 'Tiruppur', 'Udaipur', 'Ujjain', 'Vadodara',
            'Vapi', 'Varanasi', 'Vijayawada', 'Visakhapatnam', 'Warangal',
        ];
    }

    /**
     * @return list<string>
     */
    public static function countries(): array
    {
        return [
            'India', 'United Arab Emirates', 'United Kingdom', 'United States', 'Singapore', 'Germany', 'France', 'Italy',
            'Spain', 'Netherlands', 'Belgium', 'Switzerland', 'Sweden', 'Norway', 'Denmark', 'Ireland', 'Australia',
            'New Zealand', 'Canada', 'China', 'Japan', 'South Korea', 'Hong Kong', 'Taiwan', 'Malaysia', 'Thailand',
            'Vietnam', 'Indonesia', 'Philippines', 'Bangladesh', 'Sri Lanka', 'Nepal', 'Bhutan', 'Maldives', 'Pakistan',
            'Saudi Arabia', 'Qatar', 'Kuwait', 'Bahrain', 'Oman', 'Turkey', 'South Africa', 'Kenya', 'Nigeria', 'Egypt',
            'Brazil', 'Mexico', 'Poland', 'Czech Republic', 'Austria', 'Portugal', 'Greece', 'Israel', 'Russia',
        ];
    }

    /**
     * @return list<string>
     */
    public static function services(): array
    {
        return [
            'AMC', 'BIS CRS', 'BIS ISI', 'BIS Registration', 'Certification', 'EPR E-waste', 'EPR Plastic',
            'Inspection', 'LMPC', 'Product testing', 'Renewal', 'WPC ETA',
        ];
    }
}
