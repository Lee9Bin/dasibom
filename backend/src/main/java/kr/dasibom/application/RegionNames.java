package kr.dasibom.application;

import kr.dasibom.domain.Region;

/** Display current province names while retaining the service's stable district codes. */
public final class RegionNames {
    private RegionNames() {}
    public static final String INTEGRATED = "전남광주통합특별시";

    public static String displayArea(Region region) {
        return integrated(region) ? INTEGRATED : region.getAreaName();
    }

    public static boolean matches(Region region, String query) {
        return region.getName().contains(query)
            || region.getAreaName().contains(query)
            || displayArea(region).contains(query);
    }

    public static boolean matchesArea(Region region, String areaCode) {
        return areaCode.isBlank() || ("12".equals(areaCode) ? integrated(region) : region.getAreaCode().equals(areaCode));
    }

    private static boolean integrated(Region region) {
        return "29".equals(region.getAreaCode()) || "46".equals(region.getAreaCode());
    }
}
