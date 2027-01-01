// Deleted documents wait in the bin for 30 days before they are gone for good.
export const BIN_DAYS = 30

export const purgeBin = (bin, now) => bin.filter((d) => now - d.deleted < BIN_DAYS * 864e5)
