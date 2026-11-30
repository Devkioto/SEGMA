import React, { useEffect, useRef, useState } from "react";
import {
  createAuction,
  deleteAuction,
  endAuction,
  setAuctionVisibility,
  startAuction,
  verifyAuction,
} from "../../services/auctionApi";
import { getAdminAuctions } from "../../services/adminApi";
import { getWatches } from "../../services/watchApi";
import { formatCurrency } from "../../utils/cartUtils";
import { downloadAdminCsv } from "../../utils/adminCsv";
import AdminPagination from "./AdminPagination";
import AuctionManagePanel from "./AuctionManagePanel";
import { AnimatePresence } from "framer-motion";

const toLocalDateTimeInput = (date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
};

const getErrorMessage = (error) => {
  const validationErrors = error.response?.data?.errors;
  const validationMessage = validationErrors
    ? Object.values(validationErrors).flat().find(Boolean)
    : null;

  return (
    validationMessage ||
    error.response?.data?.error ||
    error.response?.data?.message ||
    error.message ||
    "Something went wrong."
  );
};

const loadAuctionList = async (page, filters) => {
  const response = await getAdminAuctions(page, filters);
  const payload = response.data;
  const auctionsData = payload?.data ?? payload;

  if (!Array.isArray(auctionsData)) {
    throw new Error("The auctions response was invalid.");
  }

  return {
    auctions: auctionsData,
    page: payload?.meta?.current_page ?? page,
    lastPage: payload?.meta?.last_page ?? 1,
  };
};

function AuctionManagement() {
  const [watches, setWatches] = useState([]);
  const [auctions, setAuctions] = useState([]);
  const [auctionPage, setAuctionPage] = useState(1);
  const [auctionLastPage, setAuctionLastPage] = useState(1);
  const [auctionSearchInput, setAuctionSearchInput] = useState("");
  const [auctionSearch, setAuctionSearch] = useState("");
  const [streamStatusFilter, setStreamStatusFilter] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("");
  const [watchId, setWatchId] = useState("");
  const [startingBid, setStartingBid] = useState("");
  const [minBidIncrement, setMinBidIncrement] = useState("1.00");
  const [startAt, setStartAt] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 5 * 60000))
  );
  const [endsAt, setEndsAt] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 65 * 60000))
  );
  const [backgroundImage, setBackgroundImage] = useState(null);
  const [loadingWatches, setLoadingWatches] = useState(true);
  const [loadingAuctions, setLoadingAuctions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [startingAuction, setStartingAuction] = useState(false);
  const [endingAuctionId, setEndingAuctionId] = useState(null);
  const [busyAuctionId, setBusyAuctionId] = useState(null); // hide/show or delete in progress
  const [confirmDeleteAuction, setConfirmDeleteAuction] = useState(null);
  const [managedAuctionId, setManagedAuctionId] = useState(null); // "Manage" panel
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [streamSetup, setStreamSetup] = useState(null);
  const backgroundImageInputRef = useRef(null);

  useEffect(() => {
    let active = true;

    const loadWatches = async () => {
      try {
        const response = await getWatches();
        const watchesData = response.data?.data;

        if (!Array.isArray(watchesData)) {
          throw new Error("The watches response was invalid.");
        }

        if (active) setWatches(watchesData);
      } catch (error) {
        if (active) setErrorMessage(`Unable to load watches: ${getErrorMessage(error)}`);
      } finally {
        if (active) setLoadingWatches(false);
      }
    };

    loadWatches();
    return () => {
      active = false;
    };
  }, []);

  const selectedWatch = watches.find((watch) => String(watch.id) === watchId);

  useEffect(() => {
    if (selectedWatch) {
      setStartingBid((Number(selectedWatch.price) * 0.8).toFixed(2));
    }
  }, [selectedWatch]);

  useEffect(() => {
    let active = true;
    setLoadingAuctions(true);

    loadAuctionList(auctionPage, {
      search: auctionSearch,
      stream_status: streamStatusFilter,
      verified: verificationFilter,
    })
      .then((result) => {
        if (active) {
          setAuctions(result.auctions);
          setAuctionPage(result.page);
          setAuctionLastPage(result.lastPage);
        }
      })
      .catch((error) => {
        if (active) setErrorMessage(`Unable to load auctions: ${getErrorMessage(error)}`);
      })
      .finally(() => {
        if (active) setLoadingAuctions(false);
      });

    return () => {
      active = false;
    };
  }, [auctionPage, auctionSearch, streamStatusFilter, verificationFilter]);

  const refreshAuctions = async () => {
    const result = await loadAuctionList(auctionPage, {
      search: auctionSearch,
      stream_status: streamStatusFilter,
      verified: verificationFilter,
    });
    setAuctions(result.auctions);
    setAuctionPage(result.page);
    setAuctionLastPage(result.lastPage);
  };

  const handleAuctionSearch = (event) => {
    event.preventDefault();
    setAuctionPage(1);
    setAuctionSearch(auctionSearchInput.trim());
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const startDate = new Date(startAt);
    const endDate = new Date(endsAt);
    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate <= startDate
    ) {
      setErrorMessage("The auction end time must be after its start time.");
      return;
    }

    const auctionData = new FormData();
    auctionData.append("watch_id", watchId);
    auctionData.append("start_at", startDate.toISOString());
    auctionData.append("ends_at", endDate.toISOString());
    auctionData.append("starting_bid", startingBid);
    auctionData.append("min_bid_increment", minBidIncrement);
    if (backgroundImage) {
      auctionData.append("background_image", backgroundImage);
    }

    setSubmitting(true);

    try {
      const response = await createAuction(auctionData);
      const auction = response.data?.data ?? response.data;

      if (!auction?.id) {
        throw new Error("The auction was created, but its ID was not returned.");
      }
      if (!auction.stream_key || !auction.rtmp_url) {
        throw new Error("The auction was created, but OBS setup details were not returned.");
      }

      setStreamSetup({
        auctionId: auction.id,
        streamKey: auction.stream_key,
        rtmpUrl: auction.rtmp_url,
        endsAt,
        isLive: false,
      });
      setWatchId("");
      setBackgroundImage(null);
      if (backgroundImageInputRef.current) {
        backgroundImageInputRef.current.value = "";
      }

      try {
        await verifyAuction(auction.id);
        setSuccessMessage("Auction created and published successfully.");
      } catch (verificationError) {
        setErrorMessage(
          `Auction created, but it could not be published: ${getErrorMessage(verificationError)}`
        );
        return;
      }

      try {
        await refreshAuctions();
      } catch (refreshError) {
        setErrorMessage(
          `Auction created and published, but the list could not be refreshed: ${getErrorMessage(refreshError)}`
        );
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartAuction = async () => {
    if (!streamSetup || streamSetup.isEnded) return;

    setErrorMessage("");
    setSuccessMessage("");
    setStartingAuction(true);

    try {
      const endDate = new Date(streamSetup.endsAt);
      const endAt = endDate > new Date() ? endDate.toISOString() : undefined;
      await startAuction(streamSetup.auctionId, endAt);
      setStreamSetup((current) => ({ ...current, isLive: true }));
      setSuccessMessage("Auction is live. Viewers can now join the stream.");
      try {
        await refreshAuctions();
      } catch (refreshError) {
        setErrorMessage(
          `Auction is live, but the list could not be refreshed: ${getErrorMessage(refreshError)}`
        );
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setStartingAuction(false);
    }
  };

  // Hide / show on the public site (reversible: nothing is deleted)
  const handleToggleVisibility = async (auction) => {
    setErrorMessage("");
    setSuccessMessage("");
    setBusyAuctionId(auction.id);
    try {
      const response = await setAuctionVisibility(auction.id, !auction.verified);
      const updated = response.data?.data ?? response.data;
      setAuctions((current) => current.map((a) => (a.id === auction.id ? { ...a, ...updated } : a)));
      setSuccessMessage(
        updated.verified
          ? `"${auction.watch?.title ?? "Auction"}" is visible on the site again.`
          : `"${auction.watch?.title ?? "Auction"}" is hidden from the site. Nothing was deleted.`
      );
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusyAuctionId(null);
    }
  };

  // Permanent delete (after the confirmation dialog). The watch is kept.
  const handleDeleteAuction = async () => {
    const auction = confirmDeleteAuction;
    if (!auction) return;
    setErrorMessage("");
    setSuccessMessage("");
    setBusyAuctionId(auction.id);
    try {
      await deleteAuction(auction.id);
      setAuctions((current) => current.filter((a) => a.id !== auction.id));
      setStreamSetup((current) => (current?.auctionId === auction.id ? null : current));
      setSuccessMessage(`Auction for "${auction.watch?.title ?? "the watch"}" deleted. The watch itself was kept.`);
      setConfirmDeleteAuction(null);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setConfirmDeleteAuction(null);
    } finally {
      setBusyAuctionId(null);
    }
  };

  const isAuctionLive = (auction) =>
    auction.stream_status === "live" && (!auction.ends_at || new Date(auction.ends_at) > new Date());

  const handleEndAuction = async (auctionId) => {
    if (!window.confirm("End this auction now? Bidding will close and the website player will stop.")) {
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    setEndingAuctionId(auctionId);

    try {
      const response = await endAuction(auctionId);
      const endedAuction = response.data?.data ?? response.data;
      setAuctions((current) =>
        current.map((auction) =>
          auction.id === auctionId ? endedAuction : auction
        )
      );
      setStreamSetup((current) =>
        current?.auctionId === auctionId
          ? { ...current, isLive: false, isEnded: true }
          : current
      );
      setSuccessMessage("Auction ended. Bidding is closed.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setEndingAuctionId(null);
    }
  };

  return (
    <section className="max-w-3xl rounded-2xl bg-white p-6 shadow-lg md:p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Add Watch to Auction</h2>
        <p className="mt-1 text-sm text-gray-500">
          Select a watch and schedule when its auction starts and ends.
        </p>
      </div>

      {loadingWatches ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-b-2 border-[#C40D2E]" />
        </div>
      ) : watches.length === 0 ? (
        <p className="rounded-lg bg-gray-50 p-4 text-gray-600">
          No watches are available to add to an auction.
        </p>
      ) : (
        <>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="auction-watch" className="mb-2 block text-sm font-medium text-gray-700">
              Watch
            </label>
            <select
              id="auction-watch"
              value={watchId}
              onChange={(event) => setWatchId(event.target.value)}
              className="w-full rounded-lg border border-gray-300 p-3 focus:border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E]/20"
              required
              disabled={submitting}
            >
              <option value="">Select a watch</option>
              {watches.map((watch) => (
                <option key={watch.id} value={watch.id}>
                  {watch.title} — {formatCurrency(watch.price)}
                </option>
              ))}
            </select>
            {selectedWatch && (
              <div className="mt-3 flex items-center gap-3 rounded-lg bg-gray-50 p-3">
                <img
                  src={selectedWatch.main_img}
                  alt={selectedWatch.title}
                  className="h-14 w-14 rounded object-cover"
                />
                <div>
                  <p className="font-medium text-gray-800">{selectedWatch.title}</p>
                  <p className="text-sm text-gray-500">
                    {formatCurrency(selectedWatch.price)}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="auction-starting-bid" className="mb-2 block text-sm font-medium text-gray-700">
                Starting bid
              </label>
              <input
                id="auction-starting-bid"
                type="number"
                min="0.01"
                step="0.01"
                value={startingBid}
                onChange={(event) => setStartingBid(event.target.value)}
                className="w-full rounded-lg border border-gray-300 p-3 focus:border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E]/20"
                required
                disabled={submitting}
              />
            </div>
            <div>
              <label htmlFor="auction-minimum-increment" className="mb-2 block text-sm font-medium text-gray-700">
                Minimum bid increase
              </label>
              <input
                id="auction-minimum-increment"
                type="number"
                min="0.01"
                step="0.01"
                value={minBidIncrement}
                onChange={(event) => setMinBidIncrement(event.target.value)}
                className="w-full rounded-lg border border-gray-300 p-3 focus:border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E]/20"
                required
                disabled={submitting}
              />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="auction-start" className="mb-2 block text-sm font-medium text-gray-700">
                Starts at
              </label>
              <input
                id="auction-start"
                type="datetime-local"
                value={startAt}
                onChange={(event) => setStartAt(event.target.value)}
                className="w-full rounded-lg border border-gray-300 p-3 focus:border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E]/20"
                required
                disabled={submitting}
              />
            </div>
            <div>
              <label htmlFor="auction-end" className="mb-2 block text-sm font-medium text-gray-700">
                Ends at
              </label>
              <input
                id="auction-end"
                type="datetime-local"
                value={endsAt}
                min={startAt}
                onChange={(event) => setEndsAt(event.target.value)}
                className="w-full rounded-lg border border-gray-300 p-3 focus:border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E]/20"
                required
                disabled={submitting}
              />
            </div>
          </div>

          <div>
            <label htmlFor="auction-background" className="mb-2 block text-sm font-medium text-gray-700">
              Auction background image <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              ref={backgroundImageInputRef}
              id="auction-background"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => setBackgroundImage(event.target.files?.[0] ?? null)}
              className="w-full rounded-lg border border-gray-300 p-3"
              disabled={submitting}
            />
            <p className="mt-1 text-xs text-gray-500">
              Use a 16:9 image, up to 4 MB.
            </p>
          </div>

          {errorMessage && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {errorMessage}
            </p>
          )}
          {successMessage && (
            <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !watchId}
            className="w-full rounded-lg bg-[#C40D2E] px-5 py-3 font-semibold text-white transition-colors hover:bg-[#a30e0e] disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
          >
            {submitting ? "Creating auction..." : "Create Auction"}
          </button>
        </form>
        {streamSetup && (
          <div className="mt-8 space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-5">
            <div>
              <h3 className="font-semibold text-gray-800">OBS connection</h3>
              <p className="mt-1 text-sm text-gray-600">
                In OBS, choose <strong>Settings → Stream → Custom</strong>.
              </p>
            </div>
            <div>
              <label htmlFor="obs-server" className="mb-1 block text-sm font-medium text-gray-700">
                Server
              </label>
              <input
                id="obs-server"
                readOnly
                value={streamSetup.rtmpUrl}
                className="w-full rounded border border-gray-300 bg-white p-2 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="obs-stream-key" className="mb-1 block text-sm font-medium text-gray-700">
                Stream key
              </label>
              <input
                id="obs-stream-key"
                readOnly
                value={streamSetup.streamKey}
                className="w-full rounded border border-gray-300 bg-white p-2 font-mono text-sm"
              />
            </div>
            <p className="text-sm text-gray-600">
              Start streaming in OBS first, then mark the auction live here.
            </p>
            <button
              type="button"
              onClick={handleStartAuction}
              disabled={startingAuction || streamSetup.isLive || streamSetup.isEnded}
              className="rounded-lg bg-[#C40D2E] px-5 py-3 font-semibold text-white transition-colors hover:bg-[#a30e0e] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {streamSetup.isLive
                ? "Auction is live"
                : streamSetup.isEnded
                  ? "Auction ended"
                : startingAuction
                  ? "Starting auction..."
                  : "Mark auction live"}
            </button>
          </div>
        )}
        <div className="mt-8">
          <h3 className="mb-1 text-lg font-semibold text-gray-800">Manage auctions</h3>
          <p className="mb-4 text-sm text-gray-500">
            Ending an auction closes bidding and hides its player on the website. Stop OBS separately to stop publishing.
          </p>
          <form onSubmit={handleAuctionSearch} className="mb-4 flex flex-col gap-3 sm:flex-row">
            <input
              value={auctionSearchInput}
              onChange={(event) => setAuctionSearchInput(event.target.value)}
              placeholder="Search auction watch..."
              className="min-w-0 flex-1 rounded border border-gray-300 p-3"
            />
            <select
              value={streamStatusFilter}
              onChange={(event) => {
                setStreamStatusFilter(event.target.value);
                setAuctionPage(1);
              }}
              aria-label="Filter auctions by stream status"
              className="rounded border border-gray-300 p-3"
            >
              <option value="">All stream statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="live">Live</option>
              <option value="ended">Ended</option>
            </select>
            <select
              value={verificationFilter}
              onChange={(event) => {
                setVerificationFilter(event.target.value);
                setAuctionPage(1);
              }}
              aria-label="Filter auctions by verification"
              className="rounded border border-gray-300 p-3"
            >
              <option value="">All verification states</option>
              <option value="1">Verified</option>
              <option value="0">Unverified</option>
            </select>
            <button type="submit" className="rounded border px-4 py-2">
              Search
            </button>
            <button
              type="button"
              onClick={() =>
                downloadAdminCsv("auctions-page.csv", [
                  { label: "Auction ID", value: (auction) => auction.id },
                  { label: "Watch", value: (auction) => auction.watch?.title },
                  { label: "Status", value: (auction) => auction.stream_status },
                  { label: "Verified", value: (auction) => auction.verified ? "Yes" : "No" },
                  { label: "Starting bid", value: (auction) => auction.starting_bid },
                  { label: "Current bid", value: (auction) => auction.current_bid },
                  { label: "Starts at", value: (auction) => auction.start_at },
                  { label: "Ends at", value: (auction) => auction.ends_at },
                ], auctions)
              }
              disabled={!auctions.length}
              className="rounded border px-4 py-2 disabled:opacity-50"
            >
              Export this page
            </button>
          </form>
          {loadingAuctions ? (
            <p className="text-sm text-gray-500">Loading auctions...</p>
          ) : auctions.length === 0 ? (
            <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
              No auctions to manage.
            </p>
          ) : (
            <div className="space-y-3">
              {auctions.map((auction) => (
                <div
                  key={auction.id}
                  className="flex flex-col gap-3 rounded-lg border border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium text-gray-800">
                      {auction.watch?.title ?? `Auction #${auction.id}`}
                      {!auction.verified && (
                        <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-gray-600">
                          Hidden from site
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-gray-500">
                      Current bid: {formatCurrency(auction.current_bid)} ·{" "}
                      {auction.stream_status === "live"
                        ? "Live"
                        : auction.stream_status === "scheduled"
                          ? "Scheduled"
                          : "Ended"}
                      {" · "}
                      {auction.number_of_bids ?? 0} bids
                    </p>
                    {/* Result of an ended auction */}
                    {auction.stream_status === "ended" && (
                      auction.winner ? (
                        <button
                          type="button"
                          onClick={() => setManagedAuctionId(auction.id)}
                          className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                          title="See the winner's details">
                          🏆 Won by {auction.winner.display_name} · {formatCurrency(Number(auction.current_bid))}
                        </button>
                      ) : (
                        <p className="mt-1 text-xs font-medium text-gray-400">Not sold (no bids)</p>
                      )
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setManagedAuctionId(auction.id)}
                      title="Details, OBS settings and editing"
                      className="rounded-lg bg-gray-900 px-4 py-2 font-semibold text-white transition-colors hover:bg-black"
                    >
                      Manage
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleVisibility(auction)}
                      disabled={busyAuctionId === auction.id}
                      title={auction.verified ? "Remove from the public auction pages (reversible)" : "Show on the public auction pages"}
                      className="rounded-lg border border-gray-300 px-4 py-2 font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {auction.verified ? "Hide from site" : "Show on site"}
                    </button>
                    {auction.stream_status !== "ended" && (
                      <button
                        type="button"
                        onClick={() => handleEndAuction(auction.id)}
                        disabled={endingAuctionId === auction.id}
                        className="rounded-lg border border-red-600 px-4 py-2 font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {endingAuctionId === auction.id ? "Ending..." : "End auction"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAuction(auction)}
                      disabled={busyAuctionId === auction.id || isAuctionLive(auction)}
                      title={isAuctionLive(auction) ? "End the auction before deleting it" : "Delete this auction permanently"}
                      className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {!loadingAuctions && (
            <AdminPagination
              page={auctionPage}
              lastPage={auctionLastPage}
              onPageChange={setAuctionPage}
              loading={loadingAuctions}
            />
          )}
        </div>
        </>
      )}

      {/* Manage: details, OBS settings, editing */}
      <AnimatePresence>
        {managedAuctionId && (
          <AuctionManagePanel
            auctionId={managedAuctionId}
            onClose={() => setManagedAuctionId(null)}
            onUpdated={(updated) =>
              setAuctions((current) =>
                current.map((a) => (a.id === updated.id ? { ...a, ...updated } : a))
              )
            }
          />
        )}
      </AnimatePresence>

      {/* Delete confirmation */}
      {confirmDeleteAuction && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onClick={() => busyAuctionId === null && setConfirmDeleteAuction(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-auction-title">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 id="delete-auction-title" className="text-lg font-bold text-gray-900">
              Delete this auction?
            </h3>
            <p className="mt-1 font-medium text-gray-700">
              {confirmDeleteAuction.watch?.title ?? `Auction #${confirmDeleteAuction.id}`}
            </p>
            <ul className="mt-4 space-y-1.5 text-sm text-gray-600">
              <li>• The auction, its bid result ({formatCurrency(confirmDeleteAuction.current_bid)}, {confirmDeleteAuction.number_of_bids ?? 0} bids) and its chat are removed permanently.</li>
              <li>• <strong>The watch itself is kept</strong> and can be put up for auction again.</li>
              <li>• To take it off the site without losing anything, use <strong>Hide from site</strong> instead.</li>
            </ul>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAuction(null)}
                disabled={busyAuctionId !== null}
                className="rounded-lg border border-gray-300 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAuction}
                disabled={busyAuctionId !== null}
                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                {busyAuctionId === confirmDeleteAuction.id && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                )}
                Delete permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default AuctionManagement;
