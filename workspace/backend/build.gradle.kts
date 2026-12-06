import org.springframework.boot.gradle.plugin.SpringBootPlugin

// プラグインの依存（Spring Boot プラグインが引き込むもの）も版を固定する → buildscript-gradle.lockfile
buildscript {
    configurations.classpath {
        resolutionStrategy.activateDependencyLocking()
    }
}

plugins {
    java
    pmd
    id("org.springframework.boot") version "4.2.0"
}

group = "arcade"
version = "0.0.1-SNAPSHOT"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(21)
    }
}

repositories {
    mavenCentral()
}

// 解決した版を gradle.lockfile に固定する。Gradle には pnpm の minimumReleaseAge に当たる仕組みがないため、
// 依存の版は lockfile の差分で確かめてから入れる。依存を足す・上げるときは ./gradlew dependencies --write-locks
dependencyLocking {
    lockAllConfigurations()
}

dependencies {
    implementation(platform(SpringBootPlugin.BOM_COORDINATES))
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.flywaydb:flyway-database-postgresql")
    runtimeOnly("org.postgresql:postgresql")

    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

// lint: ./gradlew pmdMain pmdTest（./gradlew check にも含まれる）
pmd {
    toolVersion = "7.30.0"
    ruleSetFiles = files("config/pmd/ruleset.xml")
    ruleSets = listOf()
    isConsoleOutput = true
}

tasks.withType<Test> {
    useJUnitPlatform()
}
