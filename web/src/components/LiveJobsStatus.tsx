interface Props {
  loading: boolean;
  error: boolean;
  retry: () => void;
  empty: boolean;
  filtered?: boolean;
  region?: string;
  unavailableBoards: number;
  checkedAt?: number;
  refreshing: boolean;
}

const checkedTime = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
});

export default function LiveJobsStatus({ loading, error, retry, empty, filtered, region = '', unavailableBoards, checkedAt, refreshing }: Props) {
  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-black/10 p-4 text-[13px]">
        Live openings are temporarily unavailable.
        <button type="button" onClick={retry} className="ml-2 min-h-11 font-semibold text-[#0071e3] hover:underline">Try again</button>
      </div>
    );
  }
  if (loading) return <p role="status" className="text-[13px] text-[#6e6e73]">Checking employer job boards…</p>;
  return (
    <>
      {checkedAt && (
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6e6e73]">
          <p role="status">Last checked <time dateTime={new Date(checkedAt).toISOString()}>{checkedTime.format(checkedAt)} IST</time></p>
          <button type="button" disabled={refreshing} onClick={retry} className="min-h-11 font-semibold text-[#0071e3] hover:underline disabled:opacity-60">
            {refreshing ? 'Checking…' : 'Refresh openings'}
          </button>
        </div>
      )}
      {empty && (
        <p role="status" className="text-[13px] text-[#6e6e73]">
          {filtered ? 'No openings match your filters.' : `No internship or early-career openings ${region ? region + ' ' : ''}found on the available boards.`}
        </p>
      )}
      {unavailableBoards > 0 && (
        <p role="status" className="text-[12px] text-[#6e6e73]">
          Some employer boards are temporarily unavailable. Showing results from the boards we could reach.
        </p>
      )}
    </>
  );
}
