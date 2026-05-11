export function Footer() {
  return (
    <footer className="border-t border-navy-200 bg-navy-900 text-navy-300 mt-auto">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-left">
            <p className="text-sm font-medium text-white">
              iSHARE Framework Compliance Portal
            </p>
            <p className="text-xs text-navy-400 mt-1">
              Trusted data exchange through certified participation
            </p>
          </div>
          
          <div className="flex items-center gap-6 text-xs">
            <span className="text-navy-500">
              Demo Environment
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

