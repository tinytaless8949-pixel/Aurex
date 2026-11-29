package com.aurex.assistant;

import org.junit.Test;
import static org.junit.Assert.*;

public class AurexConfigTest {
    @Test
    public void aurexAppUrlUsesHttps() {
        assertTrue(MainActivity.AUREX_APP_URL.startsWith("https://"));
        assertTrue(MainActivity.AUREX_APP_URL.contains(".run.app"));
    }
}
