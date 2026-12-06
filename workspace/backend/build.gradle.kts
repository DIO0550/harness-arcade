import org.springframework.boot.gradle.plugin.SpringBootPlugin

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
