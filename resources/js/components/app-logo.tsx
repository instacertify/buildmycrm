export default function AppLogo({ inverse = false }: { inverse?: boolean }) {
    return (
        <span className="flex min-w-0 items-center">
            <img
                src="/brand/instacertify-mark.png"
                alt=""
                className="hidden size-7 shrink-0 group-data-[collapsible=icon]:block"
            />
            <img
                src={
                    inverse
                        ? '/brand/instacertify-wordmark-white.png'
                        : '/brand/instacertify-logo.png'
                }
                alt="Instacertify"
                className="h-7 w-auto max-w-[168px] object-contain object-left group-data-[collapsible=icon]:hidden"
            />
        </span>
    );
}
