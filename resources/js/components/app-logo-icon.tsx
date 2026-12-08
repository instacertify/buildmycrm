import type { SVGAttributes } from 'react';

export default function AppLogoIcon({ className }: SVGAttributes<SVGElement>) {
    return (
        <img src="/brand/instacertify-mark.png" alt="" className={className} />
    );
}
